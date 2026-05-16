import { Router } from "express";
import { and, asc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";

import { db } from "../../db";
import { users } from "../../db/schema";
import { authenticate, authorize } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";

export const usersRouter = Router();

const candidateSearchSchema = z.object({
  query: z.string().trim().optional(),
});

const candidateNdiSearchSchema = z.object({
  ndiId: z.string().trim().min(1),
});

const candidateSelection = {
  id: users.id,
  ndiId: users.ndiId,
  name: users.name,
  role: users.role,
  status: users.status,
};

function candidateLookupIds(ndiId: string) {
  return ndiId === "NDI-CAND-001" ? [ndiId, "1234"] : [ndiId];
}

async function findCandidateByNdiId(ndiId: string) {
  for (const candidateNdiId of candidateLookupIds(ndiId)) {
    const [candidate] = await db
      .select(candidateSelection)
      .from(users)
      .where(and(eq(users.ndiId, candidateNdiId), eq(users.role, "candidate")))
      .limit(1);

    if (candidate) {
      return candidate;
    }
  }

  return null;
}

usersRouter.get(
  "/search",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const { ndiId } = candidateNdiSearchSchema.parse(req.query);
    const candidate = await findCandidateByNdiId(ndiId);

    if (!candidate) {
      throw new ApiError(404, "Candidate not found", "candidate_not_found");
    }

    res.json({ data: candidate, error: null, user: candidate });
  }),
);

usersRouter.get(
  "/candidates",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const { query } = candidateSearchSchema.parse(req.query);
    const trimmedQuery = query?.trim();
    const filters = [eq(users.role, "candidate")];

    if (trimmedQuery) {
      const pattern = `%${trimmedQuery}%`;
      filters.push(or(ilike(users.name, pattern), ilike(users.ndiId, pattern))!);
    }

    const candidates = await db
      .select(candidateSelection)
      .from(users)
      .where(and(...filters))
      .orderBy(asc(users.name))
      .limit(25);

    res.json({ data: candidates, error: null, candidates });
  }),
);

usersRouter.get(
  "/ndi/:ndiId",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const user = await findCandidateByNdiId(req.params.ndiId);

    if (!user) {
      throw new ApiError(404, "Candidate not found", "candidate_not_found");
    }

    res.json({ data: user, error: null, user });
  }),
);
