import { and, asc, desc, eq } from "drizzle-orm";
import { Router } from "express";
import QRCode from "qrcode";
import { z } from "zod";

import { db } from "../../db";
import { degreeRequests, institutions, users } from "../../db/schema";
import { authenticate, authorize, requireUser } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";
import {
  convertGradeToPercentage,
  gradeCountries,
  gradeScales,
  type GradeConversionResult,
} from "../../services/grade-conversion.service";
import {
  createNdiAcademicCertificateOffer,
  createNdiHolderDiscoveryProofRequest,
  isNdiIssuerConfigured,
  unwatchNdiProofThread,
  watchNdiProofThread,
  type NdiAcademicCertificateCredentialData,
} from "../../services/ndi.service";

export const degreeRequestsRouter = Router();

const createDegreeRequestSchema = z.object({
  requestType: z.enum(["degree", "degree_conversion"]),
  institutionId: z.string().uuid().optional(),
  programName: z.string().trim().min(2),
  sourceInstitution: z.string().trim().nullable().optional(),
  sourceDegreeTitle: z.string().trim().nullable().optional(),
  targetCredentialTitle: z
    .string()
    .trim()
    .min(2)
    .default("Academic Certificate"),
  gradingCountry: z.enum(gradeCountries).nullable().optional(),
  gradingScale: z.enum(gradeScales).nullable().optional(),
  gradeValue: z.string().trim().nullable().optional(),
  notes: z.string().trim().nullable().optional(),
});

const updateDegreeRequestStatusSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  notes: z.string().trim().nullable().optional(),
});

type DegreeRequestRecord = typeof degreeRequests.$inferSelect;

type NdiClaimStatus =
  | "holder_did_pending"
  | "credential_offer_created"
  | "accepted"
  | "failed"
  | "expired";

type DegreeRequestClaimSession = {
  id: string;
  degreeRequestId: string;
  candidateId: string;
  status: NdiClaimStatus;
  proofRequestThreadId: string;
  proofRequestURL: string;
  proofQrCodeDataUrl: string;
  proofQrPayload: string;
  deepLinkURL: string | null;
  expiresAt: Date;
  natsSubscribed: boolean;
  holderDID?: string;
  credInviteURL?: string;
  credInviteQrCodeDataUrl?: string;
  credentialOfferDeepLinkURL?: string | null;
  issueCredThreadId?: string;
  relationshipDid?: string;
  revocationId?: string;
  credentialData?: NdiAcademicCertificateCredentialData;
  error?: string;
};

const ndiClaimSessionTtlMs = 10 * 60 * 1000;
const ndiClaimSessions = new Map<string, DegreeRequestClaimSession>();

function normalizeOptionalText(value: string | null | undefined) {
  return value?.trim() ? value.trim() : null;
}

function normalizeConvertedPercentage(value: string | null) {
  if (value == null) return null;

  const percentage = Number(value);
  return Number.isFinite(percentage) ? percentage : null;
}

function formatConvertedPercentage(value: string | null) {
  const percentage = normalizeConvertedPercentage(value);
  return percentage == null ? null : percentage.toFixed(2);
}

function resolveGradeConversion(
  body: z.infer<typeof createDegreeRequestSchema>,
): GradeConversionResult | null {
  if (body.requestType !== "degree_conversion") {
    return null;
  }

  const gradeValue = normalizeOptionalText(body.gradeValue);

  if (!body.gradingCountry || !body.gradingScale || !gradeValue) {
    throw new ApiError(
      400,
      "Degree conversion requests require country, grading scale, and grade value",
      "grade_conversion_required",
    );
  }

  try {
    return convertGradeToPercentage({
      country: body.gradingCountry,
      scale: body.gradingScale,
      value: gradeValue,
    });
  } catch (error) {
    throw new ApiError(
      400,
      error instanceof Error
        ? error.message
        : "Unable to convert grade to percentage",
      "grade_conversion_invalid",
    );
  }
}

function serializeDegreeRequest(
  request: DegreeRequestRecord,
  names: {
    candidateName?: string | null;
    candidateNdiId?: string | null;
    institutionName?: string | null;
  } = {},
) {
  return {
    id: request.id,
    candidateId: request.candidateId,
    candidateName: names.candidateName ?? null,
    candidateNdiId: names.candidateNdiId ?? null,
    institutionId: request.institutionId,
    institutionName: names.institutionName ?? null,
    reviewedById: request.reviewedById,
    requestType: request.requestType,
    programName: request.programName,
    sourceInstitution: request.sourceInstitution,
    sourceDegreeTitle: request.sourceDegreeTitle,
    targetCredentialTitle: request.targetCredentialTitle,
    gradingCountry: request.gradingCountry,
    gradingScale: request.gradingScale,
    gradeValue: request.gradeValue,
    convertedPercentage: normalizeConvertedPercentage(
      request.convertedPercentage,
    ),
    conversionFormula: request.conversionFormula,
    notes: request.notes,
    status: request.status,
    ndiIssuanceState:
      request.status === "approved" ? "ready_for_academic_certificate" : null,
    requestedAt: request.requestedAt.toISOString(),
    reviewedAt: request.reviewedAt?.toISOString() ?? null,
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
  };
}

function serializeNdiClaimSession(session: DegreeRequestClaimSession) {
  const expired =
    session.expiresAt.getTime() <= Date.now() &&
    session.status === "holder_did_pending";

  return {
    sessionId: session.id,
    degreeRequestId: session.degreeRequestId,
    status: expired ? "expired" : session.status,
    proofRequestThreadId: session.proofRequestThreadId,
    proofRequestURL: session.proofRequestURL,
    proofQrCodeDataUrl: session.proofQrCodeDataUrl,
    proofQrPayload: session.proofQrPayload,
    deepLinkURL: session.deepLinkURL,
    expiresAt: session.expiresAt.toISOString(),
    natsSubscribed: session.natsSubscribed,
    holderDID: session.holderDID,
    credInviteURL: session.credInviteURL,
    credInviteQrCodeDataUrl: session.credInviteQrCodeDataUrl,
    credentialOfferDeepLinkURL: session.credentialOfferDeepLinkURL,
    issueCredThreadId: session.issueCredThreadId,
    relationshipDid: session.relationshipDid,
    revocationId: session.revocationId,
    credentialData: session.credentialData,
    error: session.error,
  };
}

function removeExpiredNdiClaimSessions() {
  const now = Date.now();

  for (const [sessionId, session] of ndiClaimSessions) {
    if (session.expiresAt.getTime() > now || session.status === "accepted") {
      continue;
    }

    unwatchNdiProofThread(session.proofRequestThreadId);

    if (session.issueCredThreadId) {
      unwatchNdiProofThread(session.issueCredThreadId);
    }

    ndiClaimSessions.delete(sessionId);
  }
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

function getNdiPayloadData(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const envelope = payload as { data?: unknown };

  return envelope.data && typeof envelope.data === "object"
    ? (envelope.data as Record<string, unknown>)
    : (payload as Record<string, unknown>);
}

function getHolderDidFromProofPayload(payload: unknown) {
  const inner = getNdiPayloadData(payload);

  if (!inner) {
    return null;
  }

  const verificationResult = inner.verification_result;

  if (
    verificationResult &&
    typeof verificationResult === "string" &&
    verificationResult !== "ProofValidated"
  ) {
    throw new Error(`Bhutan NDI proof was not validated: ${verificationResult}`);
  }

  return typeof inner.holder_did === "string" ? inner.holder_did : null;
}

function parseStudentIdNumber(candidateNdiId: string | null) {
  const digits = candidateNdiId?.match(/\d+/g)?.join("");
  const studentId = digits ? Number(digits) : Number.NaN;

  if (!Number.isFinite(studentId)) {
    throw new ApiError(
      400,
      "Candidate NDI ID must contain a numeric Student ID for Academic Certificate issuance",
      "invalid_student_id",
    );
  }

  return studentId;
}

function buildAcademicCertificateCredentialData(input: {
  request: DegreeRequestRecord;
  candidateName: string;
  candidateNdiId: string | null;
  institutionName: string;
}) {
  const baseAward =
    input.request.sourceDegreeTitle?.trim() ||
    input.request.targetCredentialTitle ||
    input.request.programName;
  const convertedPercentage = formatConvertedPercentage(
    input.request.convertedPercentage,
  );
  const titleOfAward =
    input.request.requestType === "degree_conversion" && convertedPercentage
      ? `${baseAward} - ${convertedPercentage}% standardized equivalent`
      : baseAward;

  return {
    "Issuer Name": input.institutionName,
    "Student ID": parseStudentIdNumber(input.candidateNdiId),
    "Student Name": input.candidateName,
    "Title of Award": titleOfAward,
    "College Name":
      input.request.sourceInstitution?.trim() || input.institutionName,
  } satisfies NdiAcademicCertificateCredentialData;
}

async function resolveTargetInstitution(institutionId?: string) {
  if (institutionId) {
    const [institution] = await db
      .select()
      .from(institutions)
      .where(
        and(
          eq(institutions.id, institutionId),
          eq(institutions.status, "approved"),
        ),
      )
      .limit(1);

    if (!institution) {
      throw new ApiError(
        404,
        "Approved institution not found",
        "institution_not_found",
      );
    }

    return institution;
  }

  const [demoInstitution] = await db
    .select()
    .from(institutions)
    .where(
      and(
        eq(institutions.ndiId, "NDI-INST-001"),
        eq(institutions.status, "approved"),
      ),
    )
    .limit(1);

  if (demoInstitution) {
    return demoInstitution;
  }

  const [fallbackInstitution] = await db
    .select()
    .from(institutions)
    .where(eq(institutions.status, "approved"))
    .orderBy(asc(institutions.createdAt))
    .limit(1);

  if (!fallbackInstitution) {
    throw new ApiError(
      404,
      "Approved institution not found",
      "institution_not_found",
    );
  }

  return fallbackInstitution;
}

async function resolveReviewerInstitution(userId: string) {
  const [institution] = await db
    .select()
    .from(institutions)
    .where(eq(institutions.userId, userId))
    .limit(1);

  if (!institution) {
    throw new ApiError(
      404,
      "Reviewer institution not found",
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

async function findDegreeRequestById(id: string) {
  const [request] = await db
    .select()
    .from(degreeRequests)
    .where(eq(degreeRequests.id, id))
    .limit(1);

  if (!request) {
    throw new ApiError(404, "Degree request not found", "request_not_found");
  }

  return request;
}

async function serializeWithNames(request: DegreeRequestRecord) {
  const [row] = await db
    .select({
      candidateName: users.name,
      candidateNdiId: users.ndiId,
      institutionName: institutions.name,
    })
    .from(degreeRequests)
    .innerJoin(users, eq(degreeRequests.candidateId, users.id))
    .innerJoin(institutions, eq(degreeRequests.institutionId, institutions.id))
    .where(eq(degreeRequests.id, request.id))
    .limit(1);

  return serializeDegreeRequest(request, row);
}

async function findCandidateDegreeRequestForNdiClaim(
  requestId: string,
  candidateId: string,
) {
  const [row] = await db
    .select({
      request: degreeRequests,
      candidateName: users.name,
      candidateNdiId: users.ndiId,
      institutionName: institutions.name,
    })
    .from(degreeRequests)
    .innerJoin(users, eq(degreeRequests.candidateId, users.id))
    .innerJoin(institutions, eq(degreeRequests.institutionId, institutions.id))
    .where(
      and(
        eq(degreeRequests.id, requestId),
        eq(degreeRequests.candidateId, candidateId),
      ),
    )
    .limit(1);

  if (!row) {
    throw new ApiError(404, "Degree request not found", "request_not_found");
  }

  if (row.request.status !== "approved") {
    throw new ApiError(
      409,
      "Degree request must be approved before starting NDI issuance",
      "request_not_approved",
    );
  }

  return row;
}

async function createCredentialOfferForClaimSession(
  session: DegreeRequestClaimSession,
  holderDID: string,
) {
  const row = await findCandidateDegreeRequestForNdiClaim(
    session.degreeRequestId,
    session.candidateId,
  );
  const credentialData = buildAcademicCertificateCredentialData({
    request: row.request,
    candidateName: row.candidateName,
    candidateNdiId: row.candidateNdiId,
    institutionName: row.institutionName,
  });
  const credentialOffer = await createNdiAcademicCertificateOffer({
    holderDID,
    credentialData,
  });
  const credInviteQrCodeDataUrl = await QRCode.toDataURL(
    credentialOffer.credInviteURL,
    {
      margin: 1,
      width: 256,
      color: {
        dark: "#1E3A8A",
        light: "#FFFFFF",
      },
    },
  );

  session.status = "credential_offer_created";
  session.holderDID = holderDID;
  session.credInviteURL = credentialOffer.credInviteURL;
  session.credInviteQrCodeDataUrl = credInviteQrCodeDataUrl;
  session.credentialOfferDeepLinkURL = credentialOffer.deepLinkURL ?? null;
  session.issueCredThreadId = credentialOffer.issueCredThreadId;
  session.relationshipDid = credentialOffer.relationshipDid;
  session.revocationId = credentialOffer.revocationId;
  session.credentialData = credentialData;
  unwatchNdiProofThread(session.proofRequestThreadId);

  if (credentialOffer.issueCredThreadId) {
    await watchNdiProofThread(credentialOffer.issueCredThreadId, (payload) => {
      const threadId = getNdiThreadId(payload);

      if (threadId !== credentialOffer.issueCredThreadId) {
        return false;
      }

      session.status = "accepted";
      unwatchNdiProofThread(credentialOffer.issueCredThreadId);

      return true;
    });
  }
}

async function finalizeHolderDiscoveryProof(payload: unknown) {
  const threadId = getNdiThreadId(payload);

  if (!threadId) {
    return false;
  }

  const session = ndiClaimSessions.get(threadId);

  if (!session || session.status !== "holder_did_pending") {
    return false;
  }

  try {
    const holderDID = getHolderDidFromProofPayload(payload);

    if (!holderDID) {
      return false;
    }

    await createCredentialOfferForClaimSession(session, holderDID);
  } catch (error) {
    session.status = "failed";
    session.error =
      error instanceof Error
        ? error.message
        : "Unable to create Bhutan NDI credential offer";
    unwatchNdiProofThread(threadId);
  }

  return true;
}

degreeRequestsRouter.post(
  "/",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const body = createDegreeRequestSchema.parse(req.body);
    const institution = await resolveTargetInstitution(body.institutionId);
    const gradeConversion = resolveGradeConversion(body);
    const now = new Date();

    const [request] = await db
      .insert(degreeRequests)
      .values({
        candidateId: user.id,
        institutionId: institution.id,
        requestType: body.requestType,
        programName: body.programName,
        sourceInstitution: normalizeOptionalText(body.sourceInstitution),
        sourceDegreeTitle: normalizeOptionalText(body.sourceDegreeTitle),
        targetCredentialTitle: body.targetCredentialTitle,
        gradingCountry: gradeConversion?.country ?? null,
        gradingScale: gradeConversion?.scale ?? null,
        gradeValue: gradeConversion?.normalizedValue ?? null,
        convertedPercentage:
          gradeConversion?.convertedPercentage.toFixed(2) ?? null,
        conversionFormula: gradeConversion?.conversionFormula ?? null,
        notes: normalizeOptionalText(body.notes),
        status: "pending",
        requestedAt: now,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const data = serializeDegreeRequest(request, {
      candidateName: user.name,
      candidateNdiId: user.ndiId,
      institutionName: institution.name,
    });

    res.status(201).json({ data, error: null, degreeRequest: data });
  }),
);

degreeRequestsRouter.get(
  "/me",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const rows = await db
      .select({
        request: degreeRequests,
        institutionName: institutions.name,
      })
      .from(degreeRequests)
      .innerJoin(institutions, eq(degreeRequests.institutionId, institutions.id))
      .where(eq(degreeRequests.candidateId, user.id))
      .orderBy(desc(degreeRequests.createdAt));

    const data = rows.map((row) =>
      serializeDegreeRequest(row.request, {
        candidateName: user.name,
        candidateNdiId: user.ndiId,
        institutionName: row.institutionName,
      }),
    );

    res.json({ data, error: null, degreeRequests: data });
  }),
);

degreeRequestsRouter.get(
  "/pending",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const filters = [eq(degreeRequests.status, "pending")];

    const rows = await db
      .select({
        request: degreeRequests,
        candidateName: users.name,
        candidateNdiId: users.ndiId,
        institutionName: institutions.name,
      })
      .from(degreeRequests)
      .innerJoin(users, eq(degreeRequests.candidateId, users.id))
      .innerJoin(institutions, eq(degreeRequests.institutionId, institutions.id))
      .where(and(...filters))
      .orderBy(desc(degreeRequests.createdAt));

    const data = rows.map((row) =>
      serializeDegreeRequest(row.request, row),
    );

    res.json({ data, error: null, degreeRequests: data });
  }),
);

degreeRequestsRouter.get(
  "/",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const filters = [];

    if (user.role === "institution") {
      const institution = await resolveReviewerInstitution(user.id);
      filters.push(eq(degreeRequests.institutionId, institution.id));
    }

    const rows = await db
      .select({
        request: degreeRequests,
        candidateName: users.name,
        candidateNdiId: users.ndiId,
        institutionName: institutions.name,
      })
      .from(degreeRequests)
      .innerJoin(users, eq(degreeRequests.candidateId, users.id))
      .innerJoin(institutions, eq(degreeRequests.institutionId, institutions.id))
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(degreeRequests.createdAt));

    const data = rows.map((row) =>
      serializeDegreeRequest(row.request, row),
    );

    res.json({ data, error: null, degreeRequests: data });
  }),
);

degreeRequestsRouter.post(
  "/:id/ndi-claim",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    removeExpiredNdiClaimSessions();

    const user = requireUser(req);
    await findCandidateDegreeRequestForNdiClaim(req.params.id, user.id);

    if (!isNdiIssuerConfigured()) {
      throw new ApiError(
        503,
        "Bhutan NDI issuing is not configured. Set NDI_CLIENT_ID, NDI_CLIENT_SECRET, NDI_NATS_NKEY, and the Academic Certificate schema before starting issuance.",
        "ndi_issuer_config_incomplete",
      );
    }

    const proofRequest = await createNdiHolderDiscoveryProofRequest();
    const proofQrCodeDataUrl = await QRCode.toDataURL(
      proofRequest.proofRequestURL,
      {
        margin: 1,
        width: 256,
        color: {
          dark: "#1E3A8A",
          light: "#FFFFFF",
        },
      },
    );
    const session: DegreeRequestClaimSession = {
      id: proofRequest.proofRequestThreadId,
      degreeRequestId: req.params.id,
      candidateId: user.id,
      status: "holder_did_pending",
      proofRequestThreadId: proofRequest.proofRequestThreadId,
      proofRequestURL: proofRequest.proofRequestURL,
      proofQrCodeDataUrl,
      proofQrPayload: proofRequest.proofRequestURL,
      deepLinkURL: proofRequest.deepLinkURL ?? null,
      expiresAt: new Date(Date.now() + ndiClaimSessionTtlMs),
      natsSubscribed: false,
    };

    ndiClaimSessions.set(session.id, session);
    session.natsSubscribed = await watchNdiProofThread(
      proofRequest.proofRequestThreadId,
      finalizeHolderDiscoveryProof,
    );

    res.status(201).json({
      data: serializeNdiClaimSession(session),
      error: null,
      ndiClaimSession: serializeNdiClaimSession(session),
    });
  }),
);

degreeRequestsRouter.get(
  "/ndi-claim/:sessionId",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    removeExpiredNdiClaimSessions();

    const user = requireUser(req);
    const session = ndiClaimSessions.get(req.params.sessionId);

    if (!session || session.candidateId !== user.id) {
      throw new ApiError(
        404,
        "NDI claim session not found or expired",
        "ndi_claim_session_not_found",
      );
    }

    res.json({
      data: serializeNdiClaimSession(session),
      error: null,
      ndiClaimSession: serializeNdiClaimSession(session),
    });
  }),
);

degreeRequestsRouter.patch(
  "/:id/status",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const body = updateDegreeRequestStatusSchema.parse(req.body);
    const request = await findDegreeRequestById(req.params.id);

    if (request.status !== "pending") {
      throw new ApiError(
        409,
        "Only pending degree requests can be reviewed",
        "request_already_reviewed",
      );
    }

    const now = new Date();
    const [updatedRequest] = await db
      .update(degreeRequests)
      .set({
        status: body.status,
        reviewedById: user.id,
        reviewedAt: now,
        notes: normalizeOptionalText(body.notes) ?? request.notes,
        updatedAt: now,
      })
      .where(eq(degreeRequests.id, request.id))
      .returning();

    const data = await serializeWithNames(updatedRequest);
    res.json({ data, error: null, degreeRequest: data });
  }),
);
