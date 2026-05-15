import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";

import type { AuthUser, UserRole } from "@drukcred/types";

import { env } from "../config/env";
import { db } from "../db";
import { users } from "../db/schema";
import { ApiError } from "./error";

interface JwtPayload {
  sub: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(user: Pick<AuthUser, "id" | "role">) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: "2d",
  });
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ")
      ? header.slice("Bearer ".length)
      : null;

    if (!token) {
      throw new ApiError(401, "Missing bearer token", "unauthenticated");
    }

    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload &
      jwt.JwtPayload;

    if (!payload.sub) {
      throw new ApiError(401, "Invalid token payload", "unauthenticated");
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, payload.sub))
      .limit(1);

    if (!user || user.status !== "active") {
      throw new ApiError(401, "User is not active", "unauthenticated");
    }

    req.user = {
      id: user.id,
      ndiId: user.ndiId,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
    };

    next();
  } catch (error) {
    if (error instanceof ApiError) {
      next(error);
      return;
    }

    next(new ApiError(401, "Invalid or expired token", "unauthenticated"));
  }
}

export function authorize(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new ApiError(401, "Authentication required", "unauthenticated"));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(
        new ApiError(
          403,
          "You do not have access to this resource",
          "forbidden",
        ),
      );
      return;
    }

    next();
  };
}

export function requireUser(req: Request): AuthUser {
  if (!req.user) {
    throw new ApiError(401, "Authentication required", "unauthenticated");
  }

  return req.user;
}
