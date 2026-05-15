import { and, desc, eq } from "drizzle-orm";
import { Router } from "express";

import { db } from "../../db";
import { applications, jobs } from "../../db/schema";
import { authenticate, requireUser } from "../../middleware/auth";
import { asyncHandler } from "../../middleware/error";

export const applicationsRouter = Router();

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

      res.json({ applications: rows });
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

      res.json({ applications: rows });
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

    res.json({ applications: rows });
  }),
);
