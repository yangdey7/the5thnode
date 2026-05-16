import { Router } from "express";

import { authenticate, authorize, requireUser } from "../../middleware/auth";
import { asyncHandler } from "../../middleware/error";
import {
  getMatchesForJob,
  getMatchingJobsForCandidate,
} from "../../services/matching.service";

export const matchingRouter = Router();

matchingRouter.get(
  "/jobs/:jobId/candidates",
  authenticate,
  authorize("employer", "admin"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const candidates = await getMatchesForJob(
      req.params.jobId,
      user.id,
      user.role === "admin",
    );
    const data = candidates.map((candidate) => ({
      ...candidate,
      displayCode: candidate.anonymousDisplayCode,
      hasConsent: candidate.hasApprovedConsent,
    }));
    res.json({ data, error: null, candidates: data });
  }),
);

matchingRouter.get(
  "/me/jobs",
  authenticate,
  authorize("candidate"),
  asyncHandler(async (req, res) => {
    const user = requireUser(req);
    const jobs = await getMatchingJobsForCandidate(user.id);
    res.json({ data: jobs, error: null, jobs });
  }),
);
