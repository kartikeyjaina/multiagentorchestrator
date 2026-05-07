import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/errors";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof ZodError) {
    const validationError = err as ZodError;
    return res
      .status(400)
      .json({ error: "Validation error", issues: validationError.flatten() });
  }

  if (err instanceof AppError) {
    return res
      .status(err.statusCode)
      .json({ error: err.message, code: err.code });
  }

  return res.status(500).json({ error: "Internal server error" });
}
