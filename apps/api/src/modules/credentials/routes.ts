import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import QRCode from "qrcode";
import { Router } from "express";
import { z } from "zod";

import { db } from "../../db";
import { credentials, institutions, users } from "../../db/schema";
import { authenticate, authorize, requireUser } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";
import {
  buildCredentialHashInput,
  createSalt,
  hashCredentialInput,
} from "../../services/hash.service";
import {
  buildVerificationUrl,
  hasApprovedConsent,
} from "../../services/verification.service";
import { toDate } from "../../utils/dates";

export const credentialsRouter = Router();

const issueCredentialSchema = z.object({
  candidateNdiId: z.string().min(3),
  institutionId: z.string().uuid().optional(),
  title: z.string().min(2),
  credentialType: z.string().min(2),
  courseName: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  grade: z.string().nullable().optional(),
  gpa: z.coerce.number().min(0).max(5).nullable().optional(),
  issuedAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

const revokeCredentialSchema = z.object({
  reason: z.string().min(3),
});

credentialsRouter.post(
  "/",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const issuer = requireUser(req);
    const body = issueCredentialSchema.parse(req.body);

    const [candidate] = await db
      .select()
      .from(users)
      .where(eq(users.ndiId, body.candidateNdiId))
      .limit(1);

    if (!candidate || candidate.role !== "candidate") {
      throw new ApiError(404, "Candidate not found", "candidate_not_found");
    }

    const issuingInstitution = await resolveIssuingInstitution(
      issuer.id,
      issuer.role,
      body.institutionId,
    );
    const credentialId = randomUUID();
    const createdAt = new Date();
    const issuedAt = toDate(body.issuedAt) ?? createdAt;
    const verificationUrl = buildVerificationUrl(credentialId);
    const salt = createSalt();
    const hashInput = buildCredentialHashInput({
      credentialId,
      candidateId: candidate.id,
      candidateNdiId: candidate.ndiId,
      institutionId: issuingInstitution.id,
      title: body.title,
      credentialType: body.credentialType,
      issuedAt: issuedAt.toISOString(),
      createdAt: createdAt.toISOString(),
      salt,
    });
    const hash = hashCredentialInput(hashInput);
    const qrUrl = await QRCode.toDataURL(verificationUrl);

    const [credential] = await db
      .insert(credentials)
      .values({
        id: credentialId,
        candidateId: candidate.id,
        institutionId: issuingInstitution.id,
        issuedById: issuer.id,
        title: body.title,
        credentialType: body.credentialType,
        courseName: body.courseName ?? null,
        description: body.description ?? null,
        grade: body.grade ?? null,
        gpa:
          body.gpa === undefined || body.gpa === null
            ? null
            : body.gpa.toFixed(2),
        status: "active",
        hash,
        hashInput: { ...hashInput },
        qrUrl,
        verificationUrl,
        issuedAt,
        expiresAt: toDate(body.expiresAt),
        createdAt,
        updatedAt: createdAt,
      })
      .returning();

    res.status(201).json({ credential });
  }),
);

credentialsRouter.get(
  "/me",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const candidateCredentials = await db
      .select()
      .from(credentials)
      .where(eq(credentials.candidateId, user.id))
      .orderBy(desc(credentials.issuedAt));

    res.json({ credentials: candidateCredentials });
  }),
);

credentialsRouter.get(
  "/issued",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);

    if (user.role === "admin") {
      const issuedCredentials = await db
        .select()
        .from(credentials)
        .orderBy(desc(credentials.issuedAt));
      res.json({ credentials: issuedCredentials });
      return;
    }

    const issuingInstitution = await resolveIssuingInstitution(
      user.id,
      user.role,
    );
    const issuedCredentials = await db
      .select()
      .from(credentials)
      .where(eq(credentials.institutionId, issuingInstitution.id))
      .orderBy(desc(credentials.issuedAt));

    res.json({ credentials: issuedCredentials });
  }),
);

credentialsRouter.get(
  "/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const [credential] = await db
      .select()
      .from(credentials)
      .where(eq(credentials.id, req.params.id))
      .limit(1);

    if (!credential) {
      throw new ApiError(404, "Credential not found", "credential_not_found");
    }

    if (user.role === "candidate" && credential.candidateId !== user.id) {
      throw new ApiError(
        403,
        "Candidates can only view their own credentials",
        "forbidden",
      );
    }

    if (user.role === "institution") {
      const issuingInstitution = await resolveIssuingInstitution(
        user.id,
        user.role,
      );
      if (credential.institutionId !== issuingInstitution.id) {
        throw new ApiError(
          403,
          "Institutions can only view issued credentials",
          "forbidden",
        );
      }
    }

    if (user.role === "employer") {
      const approved = await hasApprovedConsent({
        employerId: user.id,
        candidateId: credential.candidateId,
      });

      if (!approved) {
        throw new ApiError(
          403,
          "Candidate consent is required to view this credential",
          "consent_required",
        );
      }
    }

    res.json({ credential });
  }),
);

credentialsRouter.post(
  "/:id/revoke",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const body = revokeCredentialSchema.parse(req.body);
    const [credential] = await db
      .select()
      .from(credentials)
      .where(eq(credentials.id, req.params.id))
      .limit(1);

    if (!credential) {
      throw new ApiError(404, "Credential not found", "credential_not_found");
    }

    if (user.role === "institution") {
      const issuingInstitution = await resolveIssuingInstitution(
        user.id,
        user.role,
      );
      if (credential.institutionId !== issuingInstitution.id) {
        throw new ApiError(
          403,
          "Only the issuing institution can revoke this credential",
          "forbidden",
        );
      }
    }

    const [revokedCredential] = await db
      .update(credentials)
      .set({
        status: "revoked",
        revokedAt: new Date(),
        revokedReason: body.reason,
        updatedAt: new Date(),
      })
      .where(eq(credentials.id, credential.id))
      .returning();

    res.json({ credential: revokedCredential });
  }),
);

async function resolveIssuingInstitution(
  userId: string,
  role: string,
  requestedInstitutionId?: string,
) {
  const filters =
    role === "admin" && requestedInstitutionId
      ? [eq(institutions.id, requestedInstitutionId)]
      : [eq(institutions.userId, userId)];

  const [institution] = await db
    .select()
    .from(institutions)
    .where(and(...filters))
    .limit(1);

  if (!institution) {
    throw new ApiError(
      404,
      "Issuing institution not found",
      "institution_not_found",
    );
  }

  if (institution.status !== "approved") {
    throw new ApiError(
      403,
      "Institution is not approved",
      "institution_not_approved",
    );
  }

  return institution;
}
