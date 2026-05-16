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
import { verificationQrCodeOptions } from "../../utils/verification-qr";

export const credentialsRouter = Router();

const issueCredentialSchema = z.object({
  candidateNdiId: z.string().min(3),
  institutionId: z.string().uuid().optional(),
  title: z.string().min(2),
  credentialType: z.string().min(2),
  courseName: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  grade: z.string().nullable().optional(),
  gpa: z.coerce.number().min(0).max(100).nullable().optional(),
  cgpa: z.coerce.number().min(0).max(100).nullable().optional(),
  issuedAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

const revokeCredentialSchema = z.object({
  reason: z.string().min(3),
});

const credentialSchemaMetadata = {
  "Academic Certificate": {
    schemaName: "Academic Certificate",
    schemaId:
      "https://dev-schema.ngotag.com/schemas/ff021513-94b1-407d-a0ee-bb829531df42",
    isRevocable: true,
    attributes: [
      "Issuer Name",
      "Student ID",
      "Student Name",
      "Title of Award",
      "College Name",
    ],
  },
  "Employment Record": {
    schemaName: "Employment Record",
    schemaId:
      "https://dev-schema.ngotag.com/schemas/082ac45e-853e-4667-8aa1-7982feb004c5",
    isRevocable: true,
    attributes: [
      "Employment ID",
      "Position",
      "Grade",
      "Employment Type",
      "Start Date",
      "End Date",
      "Employer",
      "Salary",
    ],
  },
} as const;

function resolveCredentialSchema(credential: typeof credentials.$inferSelect) {
  const titleMatch =
    credential.title in credentialSchemaMetadata
      ? credential.title
      : credential.credentialType in credentialSchemaMetadata
        ? credential.credentialType
        : credential.title.toLowerCase().includes("bachelor") ||
            credential.title.toLowerCase().includes("certificate")
          ? "Academic Certificate"
          : null;

  return titleMatch
    ? credentialSchemaMetadata[titleMatch as keyof typeof credentialSchemaMetadata]
    : null;
}

function candidateLookupIds(ndiId: string) {
  return ndiId === "NDI-CAND-001" ? [ndiId, "1234"] : [ndiId];
}

async function findCandidateByNdiId(ndiId: string) {
  for (const candidateNdiId of candidateLookupIds(ndiId)) {
    const [candidate] = await db
      .select()
      .from(users)
      .where(eq(users.ndiId, candidateNdiId))
      .limit(1);

    if (candidate?.role === "candidate") {
      return candidate;
    }
  }

  return null;
}

function serializeCredential(
  credential: typeof credentials.$inferSelect,
  names: {
    candidateName?: string | null;
    institutionName?: string | null;
  } = {},
) {
  const schema = resolveCredentialSchema(credential);

  return {
    id: credential.id,
    candidateId: credential.candidateId,
    candidateName: names.candidateName ?? null,
    institutionId: credential.institutionId,
    institutionName: names.institutionName ?? null,
    issuedById: credential.issuedById,
    title: credential.title,
    credentialType: credential.credentialType,
    courseName: credential.courseName,
    description: credential.description,
    grade: credential.grade,
    gpa: credential.gpa,
    cgpa: credential.gpa,
    status: credential.status,
    hash: credential.hash,
    qrUrl: credential.qrUrl,
    verificationUrl: credential.verificationUrl,
    schemaName: schema?.schemaName ?? null,
    schemaId: schema?.schemaId ?? null,
    isRevocable: schema?.isRevocable ?? true,
    schemaAttributes: schema?.attributes ?? [],
    issuedAt: credential.issuedAt.toISOString(),
    expiresAt: credential.expiresAt?.toISOString() ?? null,
    revokedAt: credential.revokedAt?.toISOString() ?? null,
    revokedReason: credential.revokedReason,
    createdAt: credential.createdAt.toISOString(),
    updatedAt: credential.updatedAt.toISOString(),
  };
}

credentialsRouter.post(
  "/",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const issuer = requireUser(req);
    const body = issueCredentialSchema.parse(req.body);

    const candidate = await findCandidateByNdiId(body.candidateNdiId);

    if (!candidate) {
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
    const gpa = body.gpa ?? body.cgpa;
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
    const qrUrl = await QRCode.toDataURL(
      verificationUrl,
      verificationQrCodeOptions,
    );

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
          gpa === undefined || gpa === null
            ? null
            : gpa.toFixed(2),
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

    const data = serializeCredential(credential, {
      candidateName: candidate.name,
      institutionName: issuingInstitution.name,
    });

    res.status(201).json({ data, error: null, credential: data });
  }),
);

credentialsRouter.get(
  "/me",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const candidateCredentials = await db
      .select({
        credential: credentials,
        institutionName: institutions.name,
      })
      .from(credentials)
      .innerJoin(institutions, eq(credentials.institutionId, institutions.id))
      .where(eq(credentials.candidateId, user.id))
      .orderBy(desc(credentials.issuedAt));

    const data = candidateCredentials.map((row) =>
      serializeCredential(row.credential, {
        candidateName: user.name,
        institutionName: row.institutionName,
      }),
    );

    res.json({ data, error: null, credentials: data });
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
        .select({
          credential: credentials,
          candidateName: users.name,
          institutionName: institutions.name,
        })
        .from(credentials)
        .innerJoin(users, eq(credentials.candidateId, users.id))
        .innerJoin(institutions, eq(credentials.institutionId, institutions.id))
        .orderBy(desc(credentials.issuedAt));
      const data = issuedCredentials.map((row) =>
        serializeCredential(row.credential, row),
      );
      res.json({ data, error: null, credentials: data });
      return;
    }

    const issuingInstitution = await resolveIssuingInstitution(
      user.id,
      user.role,
    );
    const issuedCredentials = await db
      .select({
        credential: credentials,
        candidateName: users.name,
        institutionName: institutions.name,
      })
      .from(credentials)
      .innerJoin(users, eq(credentials.candidateId, users.id))
      .innerJoin(institutions, eq(credentials.institutionId, institutions.id))
      .where(eq(credentials.institutionId, issuingInstitution.id))
      .orderBy(desc(credentials.issuedAt));

    const data = issuedCredentials.map((row) =>
      serializeCredential(row.credential, row),
    );

    res.json({ data, error: null, credentials: data });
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

    const [row] = await db
      .select({
        candidateName: users.name,
        institutionName: institutions.name,
      })
      .from(credentials)
      .innerJoin(users, eq(credentials.candidateId, users.id))
      .innerJoin(institutions, eq(credentials.institutionId, institutions.id))
      .where(eq(credentials.id, credential.id))
      .limit(1);

    const data = serializeCredential(credential, row);
    res.json({ data, error: null, credential: data });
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

    const data = serializeCredential(revokedCredential);
    res.json({ data, error: null, credential: data });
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
