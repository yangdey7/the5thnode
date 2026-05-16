import { and, desc, eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";

import { db } from "../../db";
import { applications, jobs } from "../../db/schema";
import { authenticate, authorize, requireUser } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";

export const applicationsRouter = Router();

const updateApplicationStatusSchema = z.object({
  status: z.enum(["pending", "reviewed", "accepted", "rejected"]),
});

function serializeApplicationWithJob(row: {
  application: typeof applications.$inferSelect;
  job: typeof jobs.$inferSelect;
}) {
  return {
    application: {
      ...row.application,
      createdAt: row.application.createdAt.toISOString(),
      updatedAt: row.application.updatedAt.toISOString(),
    },
    job: {
      ...row.job,
      employmentType: "full_time",
      minimumGpa: row.job.minGpa,
      createdAt: row.job.createdAt.toISOString(),
      updatedAt: row.job.updatedAt.toISOString(),
    },
  };
}

applicationsRouter.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = requireUser(req);

    if (user.role === "candidate") {
      const rows = await db
        .select({
          application: applications,
          job: jobs,
        })
        .from(applications)
        .innerJoin(jobs, eq(applications.jobId, jobs.id))
        .where(eq(applications.candidateId, user.id))
        .orderBy(desc(applications.createdAt));

      const data = rows.map(serializeApplicationWithJob);
      res.json({ data, error: null, applications: data });
      return;
    }

    if (user.role === "employer") {
      const rows = await db
        .select({
          application: applications,
          job: jobs,
        })
        .from(applications)
        .innerJoin(jobs, eq(applications.jobId, jobs.id))
        .where(and(eq(jobs.employerId, user.id)))
        .orderBy(desc(applications.createdAt));

      const data = rows.map(serializeApplicationWithJob);
      res.json({ data, error: null, applications: data });
      return;
    }

    const rows = await db
      .select({
        application: applications,
        job: jobs,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .orderBy(desc(applications.createdAt));

    const data = rows.map(serializeApplicationWithJob);
    res.json({ data, error: null, applications: data });
  }),
);

applicationsRouter.get(
  "/jobs/:jobId",
  authenticate,
  authorize("employer", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const job = await getVisibleJob(req.params.jobId, user.id, user.role);
    const rows = await db
      .select({
        application: applications,
        job: jobs,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(eq(applications.jobId, job.id))
      .orderBy(desc(applications.createdAt));

    const data = rows.map(serializeApplicationWithJob);
    res.json({ data, error: null, applications: data });
  }),
);

applicationsRouter.get(
  "/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const row = await getApplicationWithJob(req.params.id);

    if (user.role === "candidate" && row.application.candidateId !== user.id) {
      throw new ApiError(
        403,
        "Candidates can only view their own applications",
        "forbidden",
      );
    }

    if (user.role === "employer" && row.job.employerId !== user.id) {
      throw new ApiError(
        403,
        "Employers can only view applications for their own jobs",
        "forbidden",
      );
    }

    const data = serializeApplicationWithJob(row);
    res.json({ data, error: null, ...data });
  }),
);

applicationsRouter.patch(
  "/:id/status",
  authenticate,
  authorize("employer", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const body = updateApplicationStatusSchema.parse(req.body);
    const row = await getApplicationWithJob(req.params.id);

    if (user.role !== "admin" && row.job.employerId !== user.id) {
      throw new ApiError(
        403,
        "Only the job owner can update this application",
        "forbidden",
      );
    }

    const [application] = await db
      .update(applications)
      .set({
        status: body.status,
        updatedAt: new Date(),
      })
      .where(eq(applications.id, row.application.id))
      .returning();

    const data = serializeApplicationWithJob({ application, job: row.job });
    res.json({ data, error: null, ...data });
  }),
);

async function getVisibleJob(jobId: string, userId: string, role: string) {
  const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);

  if (!job) {
    throw new ApiError(404, "Job not found", "job_not_found");
  }

  if (role !== "admin" && job.employerId !== userId) {
    throw new ApiError(
      403,
      "Employers can only view their own job applications",
      "forbidden",
    );
  }

  return job;
}

async function getApplicationWithJob(applicationId: string) {
  const [row] = await db
    .select({
      application: applications,
      job: jobs,
    })
    .from(applications)
    .innerJoin(jobs, eq(applications.jobId, jobs.id))
    .where(eq(applications.id, applicationId))
    .limit(1);

  if (!row) {
    throw new ApiError(404, "Application not found", "application_not_found");
  }

  return row;
}
