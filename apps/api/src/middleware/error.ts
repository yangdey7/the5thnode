import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class ApiError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, message: string, code = "api_error") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function asyncHandler<TReq extends Request = Request>(
  handler: (req: TReq, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: TReq, res: Response, next: NextFunction) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  next(
    new ApiError(
      404,
      `Route not found: ${req.method} ${req.path}`,
      "not_found",
    ),
  );
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      data: null,
      error: {
        code: "validation_error",
        message: "Request validation failed",
        details: error.flatten(),
      },
    });
  }

  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({
      data: null,
      error: {
        code: error.code,
        message: error.message,
      },
    });
  }

  console.error(error);

  return res.status(500).json({
    data: null,
    error: {
      code: "internal_error",
      message: "Internal server error",
    },
  });
}
