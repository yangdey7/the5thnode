import { eq } from "drizzle-orm";
import { Router } from "express";
import QRCode from "qrcode";
import { z } from "zod";

import { demoUsers, roles } from "@drukcred/shared";

import { db } from "../../db";
import { institutions, users } from "../../db/schema";
import { authenticate, signToken } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";
import {
  createNdiLoginProofRequest,
  isNdiNatsConfigured,
  isNdiVerifierConfigured,
  unwatchNdiProofThread,
  watchNdiProofThread,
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
  mode: "ndi";
  role: Role;
  proofRequestThreadId: string;
  proofRequestURL: string;
  deepLinkURL: string | null;
  qrPayload: string;
  qrCodeDataUrl: string;
  expiresAt: Date;
  natsSubscribed: boolean;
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
      unwatchNdiProofThread(session.proofRequestThreadId);
      ndiSessions.delete(sessionId);
    }
  }
}

function serializeNdiSession(session: NdiSession) {
  const expired = session.expiresAt.getTime() <= Date.now() && !session.auth;

  return {
    sessionId: session.id,
    mode: session.mode,
    status: session.auth
      ? "approved"
      : session.error
        ? "failed"
        : expired
          ? "expired"
          : "pending",
    proofRequestThreadId: session.proofRequestThreadId,
    proofRequestURL: session.proofRequestURL,
    deepLinkURL: session.deepLinkURL,
    qrPayload: session.qrPayload,
    qrCodeDataUrl: session.qrCodeDataUrl,
    expiresAt: session.expiresAt.toISOString(),
    natsSubscribed: session.natsSubscribed,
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

function getNdiThreadId(payload: unknown) {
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

  const threadId = getNdiThreadId(payload);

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
    session.error = `Bhutan NDI proof was not validated${
      proof.verification_result ? `: ${proof.verification_result}` : ""
    }`;
    unwatchNdiProofThread(threadId);
    return true;
  }

  const revealedAttrs = proof.requested_presentation?.revealed_attrs ?? {};
  const fullName = pickRevealedAttribute(revealedAttrs, "Full Name");
  const idNumber = pickRevealedAttribute(revealedAttrs, "ID Number");

  if (!fullName || !idNumber) {
    session.error = "Bhutan NDI proof did not include Full Name and ID Number";
    unwatchNdiProofThread(threadId);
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
  unwatchNdiProofThread(threadId);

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

    if (!isNdiVerifierConfigured()) {
      throw new ApiError(
        503,
        "Bhutan NDI verifier config is incomplete. Set NDI_CLIENT_ID, NDI_CLIENT_SECRET, and NDI_LOGIN_SCHEMA_ID or NDI_LOGIN_SCHEMA_NAME before generating a scannable NDI QR.",
        "ndi_config_incomplete",
      );
    }

    const proofRequest = await createNdiLoginProofRequest();
    const qrCodeDataUrl = await QRCode.toDataURL(proofRequest.proofRequestURL, {
      margin: 1,
      width: 256,
      color: {
        dark: "#1E3A8A",
        light: "#FFFFFF",
      },
    });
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
      natsSubscribed: false,
      demoUser: {
        ndiId: demoUser.ndiId,
        name: demoUser.name,
        role: demoUser.role,
      },
    };

    ndiSessions.set(session.id, session);

    try {
      session.natsSubscribed = await watchNdiProofThread(
        proofRequest.proofRequestThreadId,
        finalizeNdiProof,
      );
    } catch (error) {
      session.error =
        error instanceof Error
          ? error.message
          : "Unable to subscribe to Bhutan NDI NATS";
    }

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

    throw new ApiError(
      409,
      isNdiNatsConfigured()
        ? "Waiting for Bhutan NDI wallet approval"
        : "NDI proof request created, but NATS delivery is not configured. Set NDI_NATS_URL and NDI_NATS_NKEY to complete real wallet login.",
      "ndi_session_pending",
    );
  }),
);

authRouter.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  }),
);
