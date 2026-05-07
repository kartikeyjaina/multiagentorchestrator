import type { Request, Response } from 'express';

export function healthRoutes(_req: Request, res: Response) {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
}
