import { and, desc, eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";

import { db } from "../../db";
import { consentRequests, jobs, users } from "../../db/schema";
import { authenticate, authorize, requireUser } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";

export const consentRouter = Router();

const createConsentSchema = z.object({
  candidateId: z.string().uuid(),
  jobId: z.string().uuid(),
  requestType: z.string().min(2).default("profile_access"),
  message: z.string().nullable().optional(),
});

function serializeConsentRequest(
  request: typeof consentRequests.$inferSelect,
  names: {
    employerName?: string | null;
    candidateName?: string | null;
    candidateNdiId?: string | null;
    jobTitle?: string | null;
    jobCompany?: string | null;
  } = {},
) {
  return {
    id: request.id,
    employerId: request.employerId,
    employerName: names.employerName ?? null,
    candidateId: request.candidateId,
    candidateName: names.candidateName ?? null,
    candidateNdiId: names.candidateNdiId ?? null,
    jobId: request.jobId,
    jobTitle: names.jobTitle ?? null,
    jobCompany: names.jobCompany ?? null,
    requestType: request.requestType,
    message: request.message,
    status: request.status,
    requestedAt: request.requestedAt.toISOString(),
    respondedAt: request.respondedAt?.toISOString() ?? null,
    revokedAt: request.revokedAt?.toISOString() ?? null,
    expiresAt: request.expiresAt?.toISOString() ?? null,
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
  };
}

consentRouter.post(
  "/",
  authenticate,
  authorize("employer"),
  asyncHandler(async (req, res) => {
    const employer = requireUser(req);
    const body = createConsentSchema.parse(req.body);

    const [candidate] = await db
      .select()
      .from(users)
      .where(eq(users.id, body.candidateId))
      .limit(1);

    if (!candidate || candidate.role !== "candidate") {
      throw new ApiError(404, "Candidate not found", "candidate_not_found");
    }

    const [job] = await db
      .select()
      .from(jobs)
      .where(eq(jobs.id, body.jobId))
      .limit(1);

    if (!job || job.employerId !== employer.id) {
      throw new ApiError(404, "Employer job not found", "job_not_found");
    }

    const [existingPending] = await db
      .select()
      .from(consentRequests)
      .where(
        and(
          eq(consentRequests.employerId, employer.id),
          eq(consentRequests.candidateId, candidate.id),
          eq(consentRequests.jobId, job.id),
          eq(consentRequests.requestType, body.requestType),
          eq(consentRequests.status, "pending"),
        ),
      )
      .limit(1);

    if (existingPending) {
      const data = serializeConsentRequest(existingPending, {
        employerName: employer.name,
        candidateName: candidate.name,
        candidateNdiId: candidate.ndiId,
        jobTitle: job.title,
        jobCompany: job.company,
      });
      res.json({ data, error: null, consentRequest: data });
      return;
    }

    const [consentRequest] = await db
      .insert(consentRequests)
      .values({
        employerId: employer.id,
        candidateId: candidate.id,
        jobId: job.id,
        requestType: body.requestType,
        message: body.message ?? null,
      })
      .returning();

    const data = serializeConsentRequest(consentRequest, {
      employerName: employer.name,
      candidateName: candidate.name,
      candidateNdiId: candidate.ndiId,
      jobTitle: job.title,
      jobCompany: job.company,
    });
    res.status(201).json({ data, error: null, consentRequest: data });
  }),
);

consentRouter.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = requireUser(req);

    if (user.role === "candidate") {
      const rows = await db
        .select({
          request: consentRequests,
          employerName: users.name,
          jobTitle: jobs.title,
          jobCompany: jobs.company,
        })
        .from(consentRequests)
        .innerJoin(users, eq(consentRequests.employerId, users.id))
        .innerJoin(jobs, eq(consentRequests.jobId, jobs.id))
        .where(eq(consentRequests.candidateId, user.id))
        .orderBy(desc(consentRequests.createdAt));
      const data = rows.map((row) =>
        serializeConsentRequest(row.request, row),
      );
      res.json({ data, error: null, consentRequests: data });
      return;
    }

    if (user.role === "employer") {
      const rows = await db
        .select({
          request: consentRequests,
          candidateName: users.name,
          candidateNdiId: users.ndiId,
          jobTitle: jobs.title,
          jobCompany: jobs.company,
        })
        .from(consentRequests)
        .innerJoin(users, eq(consentRequests.candidateId, users.id))
        .innerJoin(jobs, eq(consentRequests.jobId, jobs.id))
        .where(eq(consentRequests.employerId, user.id))
        .orderBy(desc(consentRequests.createdAt));
      const data = rows.map((row) =>
        serializeConsentRequest(row.request, row),
      );
      res.json({ data, error: null, consentRequests: data });
      return;
    }

    const rows = await db
      .select()
      .from(consentRequests)
      .orderBy(desc(consentRequests.createdAt));
    const data = rows.map((request) => serializeConsentRequest(request));
    res.json({ data, error: null, consentRequests: data });
  }),
);

consentRouter.post(
  "/:id/approve",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const candidate = requireUser(req);
    const consentRequest = await getCandidateConsentRequest(
      req.params.id,
      candidate.id,
    );

    if (consentRequest.status !== "pending") {
      throw new ApiError(
        409,
        "Only pending consent requests can be approved",
        "invalid_status",
      );
    }

    const [updatedRequest] = await db
      .update(consentRequests)
      .set({
        status: "approved",
        respondedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(consentRequests.id, consentRequest.id))
      .returning();

    const data = await serializeConsentRequestWithNames(updatedRequest);
    res.json({ data, error: null, consentRequest: data });
  }),
);

consentRouter.post(
  "/:id/reject",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const candidate = requireUser(req);
    const consentRequest = await getCandidateConsentRequest(
      req.params.id,
      candidate.id,
    );

    if (consentRequest.status !== "pending") {
      throw new ApiError(
        409,
        "Only pending consent requests can be rejected",
        "invalid_status",
      );
    }

    const [updatedRequest] = await db
      .update(consentRequests)
      .set({
        status: "rejected",
        respondedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(consentRequests.id, consentRequest.id))
      .returning();

    const data = await serializeConsentRequestWithNames(updatedRequest);
    res.json({ data, error: null, consentRequest: data });
  }),
);

consentRouter.post(
  "/:id/revoke",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const candidate = requireUser(req);
    const consentRequest = await getCandidateConsentRequest(
      req.params.id,
      candidate.id,
    );

    if (consentRequest.status !== "approved") {
      throw new ApiError(
        409,
        "Only approved consent requests can be revoked",
        "invalid_status",
      );
    }

    const [updatedRequest] = await db
      .update(consentRequests)
      .set({
        status: "revoked",
        revokedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(consentRequests.id, consentRequest.id))
      .returning();

    const data = await serializeConsentRequestWithNames(updatedRequest);
    res.json({ data, error: null, consentRequest: data });
  }),
);

async function serializeConsentRequestWithNames(
  request: typeof consentRequests.$inferSelect,
) {
  const [[employer], [candidate], [job]] = await Promise.all([
    db.select().from(users).where(eq(users.id, request.employerId)).limit(1),
    db.select().from(users).where(eq(users.id, request.candidateId)).limit(1),
    db.select().from(jobs).where(eq(jobs.id, request.jobId)).limit(1),
  ]);

  return serializeConsentRequest(request, {
    employerName: employer?.name,
    candidateName: candidate?.name,
    candidateNdiId: candidate?.ndiId,
    jobTitle: job?.title,
    jobCompany: job?.company,
  });
}

async function getCandidateConsentRequest(id: string, candidateId: string) {
  const [consentRequest] = await db
    .select()
    .from(consentRequests)
    .where(
      and(
        eq(consentRequests.id, id),
        eq(consentRequests.candidateId, candidateId),
      ),
    )
    .limit(1);

  if (!consentRequest) {
    throw new ApiError(404, "Consent request not found", "consent_not_found");
  }

  return consentRequest;
}
