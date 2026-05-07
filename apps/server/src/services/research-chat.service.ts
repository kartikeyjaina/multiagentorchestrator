import { z } from "zod";
import { GeminiProvider } from "@deep/ai";
import { env } from "@deep/config";
import { researchMessageRepository, researchRepository } from "@deep/db";
import type { MessageRole } from "@deep/shared";
import { socketManager } from "../sockets";

const provider = new GeminiProvider({
  apiKey: env.GEMINI_API_KEY,
  model: env.GEMINI_MODEL,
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

        // If provider reported quota/exhausted (429 / RESOURCE_EXHAUSTED), return an actionable message
        let content = "I encountered an issue generating a response. Please try again.";
        try {
          // Provider errors may be nested: outer AIProviderError -> inner AIProviderError -> cause object
          const inner = aiError?.cause?.cause ?? aiError?.cause ?? aiError;
          const cause = inner;
          if (cause && (cause.status === 429 || cause.status === 'RESOURCE_EXHAUSTED')) {
            // Try to extract a human-friendly message from the provider body
            const body = typeof cause.body === 'string' ? cause.body : undefined;
            let providerMsg = undefined;
            if (body) {
              try {
                const parsed = JSON.parse(body);
                providerMsg = parsed?.error?.message;
              } catch (e) {
                providerMsg = body;
              }
            }

            content = `AI provider quota exhausted. ${providerMsg ?? 'Enable billing or request quota for your Gemini model.'}`;
          }
        } catch (e) {
          // ignore
        }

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
