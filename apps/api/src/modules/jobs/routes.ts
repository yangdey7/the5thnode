import { and, desc, eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";

import { db } from "../../db";
import { applications, jobs } from "../../db/schema";
import { authenticate, authorize, requireUser } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";

export const jobsRouter = Router();

const skillListSchema = z.array(z.string().min(1)).default([]);

const createJobSchema = z.object({
  title: z.string().min(2),
  company: z.string().min(2).optional(),
  location: z.string().nullable().optional(),
  description: z.string().min(10),
  requiredSkills: skillListSchema,
  preferredSkills: skillListSchema,
  minGpa: z.coerce.number().min(0).max(5).nullable().optional(),
});

const updateJobSchema = createJobSchema
  .partial()
  .extend({ status: z.enum(["active", "closed"]).optional() });

jobsRouter.post(
  "/",
  authenticate,
  authorize("employer", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const body = createJobSchema.parse(req.body);
    const [job] = await db
      .insert(jobs)
      .values({
        employerId: user.id,
        title: body.title,
        company: body.company ?? user.name,
        location: body.location ?? "Thimphu, Bhutan",
        description: body.description,
        requiredSkills: body.requiredSkills,
        preferredSkills: body.preferredSkills,
        minGpa:
          body.minGpa === undefined || body.minGpa === null
            ? null
            : body.minGpa.toFixed(2),
      })
      .returning();

    res.status(201).json({ job });
  }),
);

jobsRouter.get(
  "/",
  authenticate,
  asyncHandler(async (_req, res) => {
    const allJobs = await db.select().from(jobs).orderBy(desc(jobs.createdAt));
    res.json({ jobs: allJobs });
  }),
);

jobsRouter.get(
  "/mine",
  authenticate,
  authorize("employer", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);

    if (user.role === "admin") {
      const allJobs = await db
        .select()
        .from(jobs)
        .orderBy(desc(jobs.createdAt));
      res.json({ jobs: allJobs });
      return;
    }

    const employerJobs = await db
      .select()
      .from(jobs)
      .where(eq(jobs.employerId, user.id))
      .orderBy(desc(jobs.createdAt));

    res.json({ jobs: employerJobs });
  }),
);

jobsRouter.get(
  "/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const [job] = await db
      .select()
      .from(jobs)
      .where(eq(jobs.id, req.params.id))
      .limit(1);

    if (!job) {
      throw new ApiError(404, "Job not found", "job_not_found");
    }

    res.json({ job });
  }),
);

jobsRouter.patch(
  "/:id",
  authenticate,
  authorize("employer", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const body = updateJobSchema.parse(req.body);
    const [job] = await db
      .select()
      .from(jobs)
      .where(eq(jobs.id, req.params.id))
      .limit(1);

    if (!job) {
      throw new ApiError(404, "Job not found", "job_not_found");
    }

    if (user.role !== "admin" && job.employerId !== user.id) {
      throw new ApiError(
        403,
        "Only the job owner can update this job",
        "forbidden",
      );
    }

    const [updatedJob] = await db
      .update(jobs)
      .set({
        ...body,
        minGpa:
          body.minGpa === undefined || body.minGpa === null
            ? undefined
            : body.minGpa.toFixed(2),
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, job.id))
      .returning();

    res.json({ job: updatedJob });
  }),
);

jobsRouter.post(
  "/:id/apply",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const [job] = await db
      .select()
      .from(jobs)
      .where(eq(jobs.id, req.params.id))
      .limit(1);

    if (!job || job.status !== "active") {
      throw new ApiError(404, "Active job not found", "job_not_found");
    }

    const [existingApplication] = await db
      .select()
      .from(applications)
      .where(
        and(
          eq(applications.jobId, job.id),
          eq(applications.candidateId, user.id),
        ),
      )
      .limit(1);

    if (existingApplication) {
      res.json({ application: existingApplication });
      return;
    }

    const [application] = await db
      .insert(applications)
      .values({
        jobId: job.id,
        candidateId: user.id,
      })
      .returning();

    res.status(201).json({ application });
  }),
);
