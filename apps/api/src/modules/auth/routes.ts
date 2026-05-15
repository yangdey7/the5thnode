import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { Router } from "express";
import QRCode from "qrcode";
import { z } from "zod";

import { demoUsers, roles } from "@drukcred/shared";

import { db } from "../../db";
import { institutions, users } from "../../db/schema";
import { authenticate, signToken } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";
import { env } from "../../config/env";
import {
  createNdiLoginProofRequest,
  isNdiVerifierConfigured,
  isNdiWebhookConfigured,
  subscribeNdiWebhook,
} from "../../services/ndi.service";

export const authRouter = Router();

const ndiSessionTtlMs = 5 * 60 * 1000;

type Role = (typeof roles)[number];

type AuthSessionPayload = {
  token: string;
  user: {
    id: string;
    ndiId: string;
    name: string;
    role: Role;
    email: string | null;
    phone: string | null;
    status: "active" | "disabled";
  };
};

type NdiSession = {
  id: string;
  mode: "ndi" | "mock";
  role: Role;
  proofRequestThreadId: string;
  proofRequestURL: string;
  deepLinkURL: string | null;
  qrPayload: string;
  qrCodeDataUrl: string;
  expiresAt: Date;
  webhookSubscribed: boolean;
  demoUser?: {
    ndiId: string;
    name: string;
    role: Role;
  };
  auth?: AuthSessionPayload;
  holderDid?: string;
  error?: string;
};

const ndiSessions = new Map<string, NdiSession>();

const mockLoginSchema = z.object({
  ndiId: z.string().min(3),
  name: z.string().min(2),
  role: z.enum(roles),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
});

const ndiSessionSchema = z.object({
  role: z.enum(roles),
});

function removeExpiredNdiSessions() {
  const now = Date.now();

  for (const [sessionId, session] of ndiSessions) {
    if (session.expiresAt.getTime() <= now && !session.auth) {
      ndiSessions.delete(sessionId);
    }
  }
}

function serializeNdiSession(session: NdiSession) {
  const expired = session.expiresAt.getTime() <= Date.now() && !session.auth;

  return {
    sessionId: session.id,
    mode: session.mode,
    status: session.auth ? "approved" : expired ? "expired" : "pending",
    proofRequestThreadId: session.proofRequestThreadId,
    proofRequestURL: session.proofRequestURL,
    deepLinkURL: session.deepLinkURL,
    qrPayload: session.qrPayload,
    qrCodeDataUrl: session.qrCodeDataUrl,
    expiresAt: session.expiresAt.toISOString(),
    webhookSubscribed: session.webhookSubscribed,
    demoUser: session.demoUser,
    holderDid: session.holderDid,
    error: session.error,
    auth: session.auth,
  };
}

async function upsertAuthenticatedUser(body: z.infer<typeof mockLoginSchema>) {
  const demoUser = demoUsers.find((user) => user.ndiId === body.ndiId);
  const email = body.email ?? demoUser?.email ?? null;
  const phone = body.phone ?? demoUser?.phone ?? null;

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.ndiId, body.ndiId))
    .limit(1);

  const [user] = existingUser
    ? await db
        .update(users)
        .set({
          name: body.name,
          role: body.role,
          email,
          phone,
          status: "active",
          updatedAt: new Date(),
        })
        .where(eq(users.id, existingUser.id))
        .returning()
    : await db
        .insert(users)
        .values({
          ndiId: body.ndiId,
          name: body.name,
          role: body.role,
          email,
          phone,
        })
        .returning();

  if (user.role === "institution") {
    const [existingInstitution] = await db
      .select()
      .from(institutions)
      .where(eq(institutions.ndiId, user.ndiId))
      .limit(1);

    if (existingInstitution) {
      await db
        .update(institutions)
        .set({
          name: user.name,
          userId: user.id,
          status: "approved",
          updatedAt: new Date(),
        })
        .where(eq(institutions.id, existingInstitution.id));
    } else {
      await db.insert(institutions).values({
        userId: user.id,
        ndiId: user.ndiId,
        name: user.name,
        status: "approved",
      });
    }
  }

  return {
    token: signToken(user),
    user: {
      id: user.id,
      ndiId: user.ndiId,
      name: user.name,
      role: user.role,
      email: user.email,
      phone: user.phone,
      status: user.status,
    },
  } satisfies AuthSessionPayload;
}

function pickRevealedAttribute(
  revealedAttrs: Record<string, unknown>,
  name: string,
) {
  const value = revealedAttrs[name];
  const item = Array.isArray(value) ? value[0] : value;

  if (!item || typeof item !== "object" || !("value" in item)) {
    return null;
  }

  const attrValue = (item as { value?: unknown }).value;

  return typeof attrValue === "string" ? attrValue : null;
}

function getWebhookThreadId(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const envelope = payload as {
    pattern?: unknown;
    data?: { thid?: unknown };
  };

  if (typeof envelope.pattern === "string") {
    return envelope.pattern;
  }

  return typeof envelope.data?.thid === "string" ? envelope.data.thid : null;
}

async function finalizeNdiProof(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  const threadId = getWebhookThreadId(payload);

  if (!threadId) {
    return false;
  }

  const session = ndiSessions.get(threadId);

  if (!session || session.auth) {
    return false;
  }

  const envelope = payload as { data?: unknown };
  const inner =
    envelope.data && typeof envelope.data === "object" ? envelope.data : payload;
  const proof = inner as {
    type?: string;
    verification_result?: string;
    requested_presentation?: {
      revealed_attrs?: Record<string, unknown>;
    };
    holder_did?: string;
  };

  if (
    proof.type !== "present-proof/presentation-result" &&
    !proof.requested_presentation
  ) {
    return false;
  }

  if (proof.verification_result !== "ProofValidated") {
    session.error = "Bhutan NDI proof was not validated";
    return true;
  }

  const revealedAttrs = proof.requested_presentation?.revealed_attrs ?? {};
  const fullName = pickRevealedAttribute(revealedAttrs, "Full Name");
  const idNumber = pickRevealedAttribute(revealedAttrs, "ID Number");

  if (!fullName || !idNumber) {
    session.error = "Bhutan NDI proof did not include Full Name and ID Number";
    return true;
  }

  session.holderDid = proof.holder_did;
  session.auth = await upsertAuthenticatedUser({
    ndiId: idNumber,
    name: fullName,
    role: session.role,
    email: null,
    phone: null,
  });

  return true;
}

authRouter.post(
  "/mock-login",
  asyncHandler(async (req, res) => {
    const body = mockLoginSchema.parse(req.body);
    res.json(await upsertAuthenticatedUser(body));
  }),
);

authRouter.post(
  "/ndi/sessions",
  asyncHandler(async (req, res) => {
    removeExpiredNdiSessions();

    const body = ndiSessionSchema.parse(req.body);
    const demoUser = demoUsers.find((user) => user.role === body.role);

    if (!demoUser) {
      throw new ApiError(404, "Demo NDI user not found", "demo_user_not_found");
    }

    const expiresAt = new Date(Date.now() + ndiSessionTtlMs);

    if (isNdiVerifierConfigured()) {
      const proofRequest = await createNdiLoginProofRequest();
      const qrCodeDataUrl = await QRCode.toDataURL(proofRequest.proofRequestURL, {
        margin: 1,
        width: 256,
        color: {
          dark: "#1E3A8A",
          light: "#FFFFFF",
        },
      });
      const webhookSubscribed = await subscribeNdiWebhook(
        proofRequest.proofRequestThreadId,
      );
      const session: NdiSession = {
        id: proofRequest.proofRequestThreadId,
        mode: "ndi",
        role: body.role,
        proofRequestThreadId: proofRequest.proofRequestThreadId,
        proofRequestURL: proofRequest.proofRequestURL,
        deepLinkURL: proofRequest.deepLinkURL ?? null,
        qrPayload: proofRequest.proofRequestURL,
        qrCodeDataUrl,
        expiresAt,
        webhookSubscribed,
        demoUser: {
          ndiId: demoUser.ndiId,
          name: demoUser.name,
          role: demoUser.role,
        },
      };

      ndiSessions.set(session.id, session);

      res.status(201).json(serializeNdiSession(session));
      return;
    }

    const sessionId = randomUUID();
    const qrPayload = JSON.stringify({
      type: "drukcred-local-demo-ndi-login",
      sessionId,
      role: body.role,
      callback: `/api/auth/ndi/sessions/${sessionId}/verify`,
      expiresAt: expiresAt.toISOString(),
    });
    const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 1,
      width: 256,
      color: {
        dark: "#1E3A8A",
        light: "#FFFFFF",
      },
    });
    const session: NdiSession = {
      id: sessionId,
      mode: "mock",
      role: body.role,
      proofRequestThreadId: sessionId,
      proofRequestURL: qrPayload,
      deepLinkURL: null,
      qrPayload,
      qrCodeDataUrl,
      expiresAt,
      webhookSubscribed: false,
      demoUser: {
        ndiId: demoUser.ndiId,
        name: demoUser.name,
        role: demoUser.role,
      },
    };

    ndiSessions.set(session.id, session);

    res.status(201).json(serializeNdiSession(session));
  }),
);

authRouter.get(
  "/ndi/sessions/:sessionId",
  asyncHandler(async (req, res) => {
    removeExpiredNdiSessions();

    const session = ndiSessions.get(req.params.sessionId);

    if (!session) {
      throw new ApiError(
        404,
        "NDI login session not found or expired",
        "ndi_session_not_found",
      );
    }

    res.json(serializeNdiSession(session));
  }),
);

authRouter.post(
  "/ndi/sessions/:sessionId/verify",
  asyncHandler(async (req, res) => {
    removeExpiredNdiSessions();

    const session = ndiSessions.get(req.params.sessionId);

    if (!session) {
      throw new ApiError(
        404,
        "NDI login session not found or expired",
        "ndi_session_not_found",
      );
    }

    if (session.auth) {
      res.json(session.auth);
      return;
    }

    if (session.mode === "ndi") {
      throw new ApiError(
        409,
        isNdiWebhookConfigured()
          ? "Waiting for Bhutan NDI wallet approval"
          : "NDI proof request created, but webhook delivery is not configured. Set NDI_WEBHOOK_PUBLIC_URL and NDI_WEBHOOK_CLIENT_SECRET to complete real wallet login.",
        "ndi_session_pending",
      );
    }

    session.auth = await upsertAuthenticatedUser({
      ndiId: session.demoUser?.ndiId ?? "NDI-DEMO-001",
      name: session.demoUser?.name ?? "Demo NDI User",
      role: session.role,
      email: null,
      phone: null,
    });

    res.json(session.auth);
  }),
);

authRouter.post("/ndi/webhook/oauth/token", (req, res) => {
  const { client_id: clientId, client_secret: clientSecret } = req.body ?? {};

  if (
    clientId !== env.NDI_WEBHOOK_CLIENT_ID ||
    !env.NDI_WEBHOOK_CLIENT_SECRET ||
    clientSecret !== env.NDI_WEBHOOK_CLIENT_SECRET
  ) {
    res.status(401).json({ error: "invalid_client" });
    return;
  }

  res.json({
    access_token: env.NDI_WEBHOOK_CLIENT_SECRET,
    expires_in: 3600,
    token_type: "Bearer",
  });
});

authRouter.post(
  "/ndi/webhook",
  asyncHandler(async (req, res) => {
    if (
      env.NDI_WEBHOOK_CLIENT_SECRET &&
      req.headers.authorization !== `Bearer ${env.NDI_WEBHOOK_CLIENT_SECRET}`
    ) {
      throw new ApiError(401, "Invalid webhook token", "invalid_webhook_token");
    }

    const routed = await finalizeNdiProof(req.body);

    res.json({ ok: true, routed });
  }),
);

authRouter.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  }),
);
