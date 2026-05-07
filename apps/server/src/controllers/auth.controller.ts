import type { Request, Response } from "express";
import { asyncHandler } from "../middleware/async-handler";
import { authService } from "../services/auth.service";
import { parseCookieHeader } from "../config/cookie";
import type { AuthedRequest } from "../middleware/auth";

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    res.cookie(
      "refreshToken",
      result.tokens.refreshToken,
      result.cookieOptions,
    );
    res.status(201).json(result.payload);
  }),
  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    res.cookie(
      "refreshToken",
      result.tokens.refreshToken,
      result.cookieOptions,
    );
    res.json(result.payload);
  }),
  refresh: asyncHandler(async (req: Request, res: Response) => {
    const token =
      parseCookieHeader(req.headers.cookie)["refreshToken"] ??
      req.body.refreshToken;
    const result = await authService.refresh(token);
    res.cookie(
      "refreshToken",
      result.tokens.refreshToken,
      result.cookieOptions,
    );
    res.json(result.payload);
  }),
  logout: asyncHandler(async (req: Request, res: Response) => {
    const token =
      parseCookieHeader(req.headers.cookie)["refreshToken"] ??
      req.body.refreshToken;
    await authService.logout(token);
    res.clearCookie("refreshToken");
    res.status(204).send();
  }),
  logoutAll: asyncHandler(async (req: AuthedRequest, res: Response) => {
    await authService.logoutAllSessions(req.auth?.sub ?? "");
    res.status(204).send();
  }),
  me: asyncHandler(async (req: AuthedRequest, res: Response) => {
    const user = await authService.me(req.auth?.sub ?? "");
    res.json(user);
  }),
};
