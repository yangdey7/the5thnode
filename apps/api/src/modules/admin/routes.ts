import { desc, eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";

import { db } from "../../db";
import { institutions, users, verificationLogs } from "../../db/schema";
import { authenticate, authorize } from "../../middleware/auth";
import { ApiError, asyncHandler } from "../../middleware/error";

export const adminRouter = Router();

const userStatusSchema = z.object({
  status: z.enum(["active", "disabled"]),
});

adminRouter.use(authenticate, authorize("admin"));

adminRouter.get(
  "/users",
  asyncHandler(async (_req, res) => {
    const rows = await db.select().from(users).orderBy(desc(users.createdAt));
    res.json({ data: rows, error: null, users: rows });
  }),
);

adminRouter.patch(
  "/users/:id/status",
  asyncHandler(async (req, res) => {
    const body = userStatusSchema.parse(req.body);
    const [user] = await db
      .update(users)
      .set({ status: body.status, updatedAt: new Date() })
      .where(eq(users.id, req.params.id))
      .returning();

    if (!user) {
      throw new ApiError(404, "User not found", "user_not_found");
    }

    res.json({ data: user, error: null, user });
  }),
);

adminRouter.get(
  "/institutions",
  asyncHandler(async (_req, res) => {
    const rows = await db
      .select()
      .from(institutions)
      .orderBy(desc(institutions.createdAt));
    res.json({ data: rows, error: null, institutions: rows });
  }),
);

adminRouter.post(
  "/institutions/:id/approve",
  asyncHandler(async (req, res) => {
    const [institution] = await db
      .update(institutions)
      .set({ status: "approved", updatedAt: new Date() })
      .where(eq(institutions.id, req.params.id))
      .returning();

    if (!institution) {
      throw new ApiError(404, "Institution not found", "institution_not_found");
    }

    res.json({ data: institution, error: null, institution });
  }),
);

adminRouter.post(
  "/institutions/:id/reject",
  asyncHandler(async (req, res) => {
    const [institution] = await db
      .update(institutions)
      .set({ status: "rejected", updatedAt: new Date() })
      .where(eq(institutions.id, req.params.id))
      .returning();

    if (!institution) {
      throw new ApiError(404, "Institution not found", "institution_not_found");
    }

    res.json({ data: institution, error: null, institution });
  }),
);

adminRouter.get(
  "/verification-logs",
  asyncHandler(async (_req, res) => {
    const logs = await db
      .select()
      .from(verificationLogs)
      .orderBy(desc(verificationLogs.createdAt));

    res.json({ data: logs, error: null, verificationLogs: logs });
  }),
);
