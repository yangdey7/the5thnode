import { Router } from "express";
import { eq } from "drizzle-orm";

import { db } from "../../db";
import { users } from "../../db/schema";
import { authenticate, authorize } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";

export const usersRouter = Router();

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
