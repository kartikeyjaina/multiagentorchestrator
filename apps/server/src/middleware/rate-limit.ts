import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors';

const bucket = new Map<string, { count: number; resetAt: number }>();

export function rateLimitMiddleware(req: Request, _res: Response, next: NextFunction) {
  const key = req.ip ?? 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const limit = 120;
  const existing = bucket.get(key);

  if (!existing || existing.resetAt <= now) {
    bucket.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (existing.count >= limit) {
    return next(new AppError('Too many requests', 429, 'RATE_LIMITED'));
  }

  existing.count += 1;
  return next();
}
