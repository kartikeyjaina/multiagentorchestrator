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
  constructor(
    private readonly config: {
      apiKey: string;
      model: string;
      baseUrl?: string;
      fetchImpl?: typeof fetch;
    },
  ) {}

  async generateText<TParsed = string>(
    input: GenerateTextInput,
  ): Promise<GenerateTextOutput<TParsed>> {
    const retries = input.retries ?? 2;
    const timeoutMs = input.timeoutMs ?? 45_000;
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
        if (attempt < retries) {
          await new Promise((resolve) =>
            setTimeout(resolve, exponentialBackoffDelay(attempt)),
          );
        }
      }
    }

    throw new AIProviderError("GeminiProvider exhausted retries.", lastError);
  }

  private async generateOnce<TParsed = string>(
    input: GenerateTextInput,
  ): Promise<GenerateTextOutput<TParsed>> {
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
      throw new AIProviderError(
        `Gemini request failed with status ${response.status}`,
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

    return output as GenerateTextOutput<TParsed>;
  }
}
