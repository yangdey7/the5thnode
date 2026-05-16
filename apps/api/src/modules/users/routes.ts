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
      .select({
        id: users.id,
        ndiId: users.ndiId,
        name: users.name,
        role: users.role,
        status: users.status,
      })
      .from(users)
      .where(and(...filters))
      .orderBy(asc(users.name))
      .limit(25);

    res.json({ candidates });
  }),
);

usersRouter.get(
  "/ndi/:ndiId",
  authenticate,
  authorize("institution", "admin"),
  asyncHandler(async (req, res) => {
    const [user] = await db
      .select({
        id: users.id,
        ndiId: users.ndiId,
        name: users.name,
        role: users.role,
        status: users.status,
      })
      .from(users)
      .where(eq(users.ndiId, req.params.ndiId))
      .limit(1);

    if (!user) {
      throw new ApiError(404, "User not found", "user_not_found");
    }

    res.json({ user });
  }),
);
