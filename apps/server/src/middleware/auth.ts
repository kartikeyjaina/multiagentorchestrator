import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "@deep/config";
import { AuthError } from "../utils/errors";

export type JwtPayload = {
  sub: string;
  role: string;
  sessionId: string;
};

export interface AuthedRequest extends Request {
  auth?: JwtPayload;
}

export function authMiddleware(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction,
) {
  // Development bypass: allow requests in dev when DEV_BYPASS_AUTH=true
  const _env = process.env as Record<string, string | undefined>;
  if (
    _env["NODE_ENV"] === "development" &&
    _env["DEV_BYPASS_AUTH"] === "true"
  ) {
    // Use a valid 24-char hex string for Mongo ObjectId fields in dev
    req.auth = {
      sub: "000000000000000000000000",
      role: "admin",
      sessionId: "dev",
    } as JwtPayload;
    return next();
  }

  const header = req.headers.authorization;
  // If no Authorization header is present, allow anonymous access
  // (this lets public endpoints like chat work without a token).
  // If a header *is* present but invalid, reject with AuthError.
  if (!header) {
    return next();
  }
  if (!header.startsWith("Bearer ")) {
    return next(new AuthError());
  }

  try {
    const token = header.slice("Bearer ".length);
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
    req.auth = decoded;
    return next();
  } catch {
    return next(new AuthError("Invalid access token"));
  }
}

export function permissionMiddleware(roles: string[]) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new AuthError());
    }

    if (!roles.includes(req.auth.role)) {
      return next(new AuthError("Insufficient permissions"));
    }

    return next();
  };
}
