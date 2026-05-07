import { z } from "zod";
import { OpenRouterProvider } from "@deep/ai";
import { env } from "@deep/config";
import { researchMessageRepository, researchRepository } from "@deep/db";
import type { MessageRole } from "@deep/shared";
import { socketManager } from "../sockets";

const provider = new OpenRouterProvider({
  apiKey: env.OPENROUTER_API_KEY,
  model: env.OPENROUTER_MODEL,
  appName: "Deep Research Platform",
  siteUrl: env.SERVER_URL,
});

export const researchChatService = {
  async sendMessage(userId: string, researchId: string, message: string) {
    try {
      // For public access, be lenient with research lookup
      let research: any;
      try {
        research = await researchRepository.findById(researchId);
      } catch (err) {
        // Research not found - create a new one for anonymous user
        if (userId.startsWith("anon_")) {
          research = await researchRepository.create({
            userId,
            query: message,
            status: "running",
            graph: { rootQuery: message, nodes: [], edges: [] },
            citations: [],
            tokenUsage: { input: 0, output: 0, total: 0 },
            durationMs: 0,
          } as any);
          // Update researchId for subsequent operations
          researchId = research.id;
        } else {
          throw err;
        }
      }

      // Store user message
      const userMsg = await researchMessageRepository.create({
        researchId,
        userId,
        role: "user" as MessageRole,
        content: message,
        citations: [],
        confidence: 1.0,
      } as any);

      // Get research context and chat history
      const messages =
        await researchMessageRepository.findByResearchId(researchId);
      const synthesis = research?.synthesis || "Starting research synthesis...";
      const query = research?.query || message;

      // Build context for AI
      const chatHistory = messages
        .filter((m: any) => m.id !== userMsg.id)
        .map(
          (m: any) =>
            `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`,
        )
        .join("\n");

      const prompt = `You are a research assistant helping to analyze and discuss research findings.

Research Query: ${query}
Research Synthesis: ${synthesis}

Previous Chat:
${chatHistory || "(No previous messages)"}

User's latest question: ${message}

Respond concisely with insights based on the research. Be specific and cite relevant information.`;

      try {
        // Call AI for response - with proper error handling
        const response = await provider.generateText({
          prompt,
          temperature: 0.7,
          maxTokens: 500,
          retries: 1,
          timeoutMs: 30000,
        });

        const responseContent =
          response.rawText ||
          response.parsed ||
          "I could not generate a response.";

        // Store assistant message
        const assistantMsg = await researchMessageRepository.create({
          researchId,
          userId,
          role: "assistant" as MessageRole,
          content: responseContent,
          citations: [],
          confidence: 0.85,
        } as any);

        // Emit via socket
        socketManager.emit(researchId, "research:completed", {
          researchId,
          message: assistantMsg,
          timestamp: new Date().toISOString(),
        });

        return assistantMsg;
      } catch (aiError: any) {
        console.error("AI generation error:", aiError);

        // Extract a meaningful message from the provider error
        let content = "I encountered an issue generating a response. Please try again.";
        try {
          const msg: string = aiError?.message ?? "";

          if (/quota|resource.?exhausted|rate.?limit|too.?many.?requests|free.?tier|429|insufficient.?credits/i.test(msg)) {
            content = "OpenRouter quota or rate limit reached. Please wait a moment and try again.";
          } else if (/api.?key|invalid.?key|unauthorized|authentication/i.test(msg)) {
            content = "AI provider authentication failed. Please contact support.";
          } else if (/model.*not found|not found.*model/i.test(msg)) {
            content = "AI model configuration error. Please contact support.";
          } else if (/timed? out/i.test(msg)) {
            content = "AI request timed out. Please try again.";
          } else if (msg.length > 0) {
            content = process.env["NODE_ENV"] === "development"
              ? `AI error: ${msg.slice(0, 200)}`
              : "I encountered an issue generating a response. Please try again.";
          }
        } catch (_) {
          // ignore extraction errors, keep generic message
        }

        console.error("Fallback assistant content:", content);
        const fallbackMsg = await researchMessageRepository.create({
          researchId,
          userId,
          role: "assistant" as MessageRole,
          content,
          citations: [],
          confidence: 0.5,
        } as any);

        return fallbackMsg;
      }
    } catch (error) {
      console.error("Chat service error:", error);
      throw error;
    }
  },

  async getMessages(userId: string, researchId: string) {
    try {
      const messages =
        await researchMessageRepository.findByResearchId(researchId);
      return messages || [];
    } catch (error) {
      console.error("Get messages error:", error);
      return [];
    }
  },

  async deleteMessage(userId: string, messageId: string) {
    const message = await researchMessageRepository.findById(messageId);
    if (!message || message.userId !== userId) {
      throw new Error("Message not found or access denied");
    }

    return { success: true };
  },
};
