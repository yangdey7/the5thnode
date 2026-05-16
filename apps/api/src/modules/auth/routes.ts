import { Router } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { demoUsers, roles } from "@drukcred/shared";

import { db } from "../../db";
import { institutions, users } from "../../db/schema";
import { authenticate, signToken } from "../../middleware/auth";
import { asyncHandler } from "../../middleware/error";

export const authRouter = Router();

const mockLoginSchema = z.object({
  ndiId: z.string().min(3),
  name: z.string().min(2),
  role: z.enum(roles),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
});

authRouter.post(
  "/mock-login",
  asyncHandler(async (req, res) => {
    const body = mockLoginSchema.parse(req.body);
    const demoUser = demoUsers.find((user) => user.ndiId === body.ndiId);
    const email = body.email ?? demoUser?.email ?? null;
    const phone = body.phone ?? demoUser?.phone ?? null;

    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.ndiId, body.ndiId))
      .limit(1);

    const [user] = existingUser
      ? await db
          .update(users)
          .set({
            name: body.name,
            role: body.role,
            email,
            phone,
            status: "active",
            updatedAt: new Date(),
          })
          .where(eq(users.id, existingUser.id))
          .returning()
      : await db
          .insert(users)
          .values({
            ndiId: body.ndiId,
            name: body.name,
            role: body.role,
            email,
            phone,
          })
          .returning();

    if (user.role === "institution") {
      const [existingInstitution] = await db
        .select()
        .from(institutions)
        .where(eq(institutions.ndiId, user.ndiId))
        .limit(1);

      if (existingInstitution) {
        await db
          .update(institutions)
          .set({
            name: user.name,
            userId: user.id,
            status: "approved",
            updatedAt: new Date(),
          })
          .where(eq(institutions.id, existingInstitution.id));
      } else {
        await db.insert(institutions).values({
          userId: user.id,
          ndiId: user.ndiId,
          name: user.name,
          status: "approved",
        });
      }
    }

    res.json({
      token: signToken(user),
      user: {
        id: user.id,
        ndiId: user.ndiId,
        name: user.name,
        role: user.role,
        email: user.email,
        phone: user.phone,
        status: user.status,
      },
    });
  }),
);

authRouter.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  }),
);
