import type { Response, NextFunction } from "express";
import { asyncHandler } from "../middleware/async-handler";
import type { AuthedRequest } from "../middleware/auth";
import { researchChatService } from "../services/research-chat.service";

// Helper to get user ID (authenticated or anonymous)
function getUserId(req: AuthedRequest): string {
  // If authenticated, use auth sub
  if (req.auth?.sub) {
    return req.auth.sub;
  }

  // Otherwise use session-based anonymous ID
  const anyReq = req as any;
  if (!anyReq.session) {
    anyReq.session = {};
  }
  if (!anyReq.session.anonymousId) {
    anyReq.session.anonymousId = `anon_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }
  return anyReq.session.anonymousId;
}

export const researchChatController = {
  sendMessage: asyncHandler(async (req: AuthedRequest, res: Response) => {
    const researchId = req.params["id"] as string;
    const { message } = req.body;

    if (!message || typeof message !== "string") {
      res.status(400).json({ error: "Message content required" });
      return;
    }

    if (message.trim().length === 0) {
      res.status(400).json({ error: "Message cannot be empty" });
      return;
    }

    try {
      const userId = getUserId(req);
      const result = await researchChatService.sendMessage(
        userId,
        researchId,
        message,
      );
      res.status(201).json(result);
    } catch (error: any) {
      console.error("Chat controller error:", error);
      if (error.message.includes("not found")) {
        res.status(404).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: "Failed to send message" });
    }
  }),

  getMessages: asyncHandler(async (req: AuthedRequest, res: Response) => {
    const researchId = req.params["id"] as string;
    try {
      const userId = getUserId(req);
      const messages = await researchChatService.getMessages(
        userId,
        researchId,
      );
      res.json({ messages });
    } catch (error: any) {
      if (error.message.includes("not found")) {
        res.status(404).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: "Failed to retrieve messages" });
    }
  }),

  deleteMessage: asyncHandler(async (req: AuthedRequest, res: Response) => {
    const messageId = req.params["messageId"] as string;
    try {
      const userId = getUserId(req);
      const result = await researchChatService.deleteMessage(userId, messageId);
      res.json(result);
    } catch (error: any) {
      if (error.message.includes("not found")) {
        res.status(404).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: "Failed to delete message" });
    }
  }),
};
