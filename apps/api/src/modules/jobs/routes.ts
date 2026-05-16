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
  employmentType: z.string().nullable().optional(),
  requiredSkills: skillListSchema,
  preferredSkills: skillListSchema,
  minGpa: z.coerce.number().min(0).max(100).nullable().optional(),
  minimumGpa: z.coerce.number().min(0).max(100).nullable().optional(),
});

const updateJobSchema = createJobSchema
  .partial()
  .extend({ status: z.enum(["active", "closed"]).optional() });

function serializeJob(job: typeof jobs.$inferSelect) {
  return {
    id: job.id,
    employerId: job.employerId,
    title: job.title,
    company: job.company,
    location: job.location,
    description: job.description,
    employmentType: "full_time",
    requiredSkills: job.requiredSkills,
    preferredSkills: job.preferredSkills,
    minimumGpa: job.minGpa,
    minGpa: job.minGpa,
    status: job.status,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}

jobsRouter.post(
  "/",
  authenticate,
  authorize("employer", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const body = createJobSchema.parse(req.body);
    const minGpa = body.minimumGpa ?? body.minGpa;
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
          minGpa === undefined || minGpa === null
            ? null
            : minGpa.toFixed(2),
      })
      .returning();

    const data = serializeJob(job);
    res.status(201).json({ data, error: null, job: data });
  }),
);

jobsRouter.get(
  "/",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = requireUser(req);

    if (user.role === "candidate") {
      const openJobs = await db
        .select()
        .from(jobs)
        .where(eq(jobs.status, "active"))
        .orderBy(desc(jobs.createdAt));
      const data = openJobs.map(serializeJob);
      res.json({ data, error: null, jobs: data });
      return;
    }

    if (user.role === "employer") {
      const employerJobs = await db
        .select()
        .from(jobs)
        .where(eq(jobs.employerId, user.id))
        .orderBy(desc(jobs.createdAt));
      const data = employerJobs.map(serializeJob);
      res.json({ data, error: null, jobs: data });
      return;
    }

    const allJobs = await db.select().from(jobs).orderBy(desc(jobs.createdAt));
    const data = allJobs.map(serializeJob);
    res.json({ data, error: null, jobs: data });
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
      const data = allJobs.map(serializeJob);
      res.json({ data, error: null, jobs: data });
      return;
    }

    const employerJobs = await db
      .select()
      .from(jobs)
      .where(eq(jobs.employerId, user.id))
      .orderBy(desc(jobs.createdAt));

    const data = employerJobs.map(serializeJob);
    res.json({ data, error: null, jobs: data });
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

    const data = serializeJob(job);
    res.json({ data, error: null, job: data });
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

    const { minimumGpa, minGpa, ...jobUpdates } = body;
    const normalizedMinGpa = minimumGpa ?? minGpa;

    const [updatedJob] = await db
      .update(jobs)
      .set({
        ...jobUpdates,
        minGpa:
          normalizedMinGpa === undefined || normalizedMinGpa === null
            ? undefined
            : normalizedMinGpa.toFixed(2),
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, job.id))
      .returning();

    const data = serializeJob(updatedJob);
    res.json({ data, error: null, job: data });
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
      const data = {
        ...existingApplication,
        createdAt: existingApplication.createdAt.toISOString(),
        updatedAt: existingApplication.updatedAt.toISOString(),
      };
      res.json({
        data,
        error: null,
        application: data,
      });
      return;
    }

    const [application] = await db
      .insert(applications)
      .values({
        jobId: job.id,
        candidateId: user.id,
      })
      .returning();

    const data = {
      ...application,
      createdAt: application.createdAt.toISOString(),
      updatedAt: application.updatedAt.toISOString(),
    };
    res.status(201).json({ data, error: null, application: data });
  }),
);
