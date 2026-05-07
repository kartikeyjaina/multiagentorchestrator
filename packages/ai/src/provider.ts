import { z } from "zod";
import type {
  AIProvider,
  GenerateTextInput,
  GenerateTextOutput,
} from "./types";
import {
  AIProviderError,
  exponentialBackoffDelay,
  parseModelText,
  withTimeout,
} from "./utils";

const geminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z
            .array(z.object({ text: z.string().default("") }))
            .default([]),
        }),
        finishReason: z.string().optional(),
      }),
    )
    .default([]),
  usageMetadata: z
    .object({
      promptTokenCount: z.number().optional(),
      candidatesTokenCount: z.number().optional(),
      totalTokenCount: z.number().optional(),
    })
    .optional(),
});

export class GeminiProvider implements AIProvider {
  // Simple cross-instance rate limiting: ensure at least `rateLimitMs`
  // between requests to avoid provider-side rate limits.
  private static lastRequestAt = 0;

  constructor(
    private readonly config: {
      apiKey: string;
      model: string;
      baseUrl?: string;
      fetchImpl?: typeof fetch;
      // minimum milliseconds between requests (default: 500ms)
      rateLimitMs?: number;
    },
  ) {}

  async generateText<TParsed = string>(
    input: GenerateTextInput,
  ): Promise<GenerateTextOutput<TParsed>> {
    const retries = input.retries ?? 5;
    const timeoutMs = input.timeoutMs ?? 60_000;
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        const result = await withTimeout(
          this.generateOnce(input),
          timeoutMs,
          `Gemini request timed out after ${timeoutMs}ms`,
        );
        return result as GenerateTextOutput<TParsed>;
      } catch (error) {
        lastError = error;
        // If Gemini returned a 429 with a Retry-After hint, honor it before retrying.
        const maybeRetryAfterMs =
          (error instanceof Error && (error as any).cause?.retryAfterMs) ??
          undefined;

        if (attempt < retries) {
          if (typeof maybeRetryAfterMs === "number" && maybeRetryAfterMs > 0) {
            // Add small jitter to avoid thundering herd
            const jitter = Math.floor(Math.random() * 500);
            await new Promise((resolve) =>
              setTimeout(resolve, maybeRetryAfterMs + jitter),
            );
          } else {
            await new Promise((resolve) =>
              setTimeout(resolve, exponentialBackoffDelay(attempt)),
            );
          }
        }
      }
    }

    throw new AIProviderError("GeminiProvider exhausted retries.", lastError);
  }

  private async generateOnce<TParsed = string>(
    input: GenerateTextInput,
  ): Promise<GenerateTextOutput<TParsed>> {
    // Enforce a minimum delay between provider requests to reduce 429s.
    const rateLimitMs = this.config.rateLimitMs ?? 500;
    const now = Date.now();
    const elapsed = now - (GeminiProvider.lastRequestAt ?? 0);
    if (elapsed < rateLimitMs) {
      const waitMs = rateLimitMs - elapsed + Math.floor(Math.random() * 100);
      await new Promise((r) => setTimeout(r, waitMs));
    }
    const fetchImpl = this.config.fetchImpl ?? fetch;
    const endpoint = `${this.config.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta"}/models/${this.config.model}:generateContent?key=${this.config.apiKey}`;

    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: input.prompt }],
          },
        ],
        systemInstruction: input.systemPrompt
          ? { parts: [{ text: input.systemPrompt }] }
          : undefined,
        generationConfig: {
          temperature: input.temperature ?? 0.2,
          maxOutputTokens: input.maxTokens ?? 4096,
        },
      }),
    });

    type GeminiResponse = z.infer<typeof geminiResponseSchema>;

    if (!response.ok) {
      // Read body for diagnostics
      let bodyText: string | undefined;
      try {
        bodyText = await response.text();
      } catch (e) {
        bodyText = undefined;
      }

      // Try to extract RetryInfo from the JSON body (some Gemini errors include retryDelay)
      let retryAfterMs: number | undefined;
      try {
        if (bodyText) {
          const parsedBody = JSON.parse(bodyText);
          const details = parsedBody?.error?.details;
          if (Array.isArray(details)) {
            for (const d of details) {
              const atType = d?.['@type'];
              if (typeof atType === 'string' && atType.includes("RetryInfo") && d.retryDelay) {
                // retryDelay may be a string like "52s" or an ISO 8601 duration
                const match = String(d.retryDelay).match(/(\d+)s/);
                if (match) {
                  retryAfterMs = Number(match[1]) * 1000;
                } else {
                  const asNumber = Number(d.retryDelay);
                  if (!Number.isNaN(asNumber)) retryAfterMs = asNumber * 1000;
                }
              }
            }
          }
        }
      } catch (e) {
        // ignore JSON parse errors
      }

      // Fallback to Retry-After header if present
      try {
        const retryAfterHeader = response.headers.get("retry-after");
        if (!retryAfterMs && retryAfterHeader) {
          const seconds = Number(retryAfterHeader);
          if (!Number.isNaN(seconds)) {
            retryAfterMs = seconds * 1000;
          } else {
            const date = Date.parse(retryAfterHeader);
            if (!Number.isNaN(date)) retryAfterMs = Math.max(0, date - Date.now());
          }
        }
      } catch (e) {}

      const cause = { status: response.status, body: bodyText, retryAfterMs };
      throw new AIProviderError(
        `Gemini request failed with status ${response.status}`,
        cause,
      );
    }

    const data = geminiResponseSchema.parse(await response.json());
    const rawText = data.candidates
      .flatMap((candidate: GeminiResponse["candidates"][number]) =>
        candidate.content.parts.map(
          (
            part: GeminiResponse["candidates"][number]["content"]["parts"][number],
          ) => part.text,
        ),
      )
      .join("\n")
      .trim();
    const parsed = parseModelText<TParsed>(rawText, input.responseSchema);

    const usage = data.usageMetadata
      ? {
          inputTokens: data.usageMetadata.promptTokenCount ?? 0,
          outputTokens: data.usageMetadata.candidatesTokenCount ?? 0,
          totalTokens: data.usageMetadata.totalTokenCount ?? 0,
        }
      : undefined;

    const output = {
      rawText,
      model: this.config.model,
      ...(usage ? { usage } : {}),
      ...(parsed !== undefined ? { parsed } : {}),
    };

    // record request time after successful parse
    GeminiProvider.lastRequestAt = Date.now();

    return output as GenerateTextOutput<TParsed>;
  }
}
