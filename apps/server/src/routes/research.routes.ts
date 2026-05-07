import { Router } from "express";
import { researchController } from "../controllers/research.controller";
import { researchChatController } from "../controllers/research-chat.controller";
import { authMiddleware } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { researchCreateSchema } from "../schemas/research.schema";
import { z } from "zod";

export const researchRoutes = Router();

// Schema validation
const sendMessageSchema = z.object({
  message: z.string().min(1).max(5000),
});

// PUBLIC CHAT ROUTES - No auth required
researchRoutes.post(
  "/:id/chat",
  validateBody(sendMessageSchema),
  researchChatController.sendMessage,
);
researchRoutes.get("/:id/chat", researchChatController.getMessages);
researchRoutes.delete(
  "/:id/chat/:messageId",
  researchChatController.deleteMessage,
);

// PROTECTED ROUTES - Auth required
// researchRoutes.use(authMiddleware);
researchRoutes.post(
  "/",
  validateBody(researchCreateSchema),
  researchController.startResearch,
);
researchRoutes.get("/", researchController.listResearches);
researchRoutes.get("/:id", researchController.getResearch);
