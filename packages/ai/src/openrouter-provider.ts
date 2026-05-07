/**
 * OpenRouterProvider — uses OpenRouter API to access Gemini and other models.
 *
 * OpenRouter provides a unified API for multiple LLM providers including:
 * - Google Gemini (all versions)
 * - OpenAI GPT models
 * - Anthropic Claude
 * - Meta Llama
 * - And many more
 *
 * Benefits over direct Gemini SDK:
 * - No free-tier quota limits (pay-as-you-go)
 * - Access to multiple providers through one API
 * - Better rate limiting and reliability
 * - Automatic fallback between providers
 */

import type { AIProvider, GenerateTextInput, GenerateTextOutput } from "./types";
import {
  AIProviderError,
  exponentialBackoffDelay,
  parseModelText,
  withTimeout,
} from "./utils";

// ─── Error classification ─────────────────────────────────────────────────────

const QUOTA_PATTERNS: RegExp[] = [
  /quota/i,
  /resource.?exhausted/i,
  /rate.?limit/i,
  /too.?many.?requests/i,
  /429/,
  /insufficient.?credits/i,
];

const NON_RETRYABLE_PATTERNS: RegExp[] = [
  /api.?key/i,
  /invalid.?key/i,
  /unauthorized/i,
  /authentication/i,
  /\bmodel\b.*\bnot found\b/i,
  /\bnot found\b.*\bmodel\b/i,
  /invalid.?request/i,
  /400/,
];

interface ErrorClassification {
  isRetryable: boolean;
  isQuota: boolean;
  userMessage: string;
}

function classifyError(err: unknown): ErrorClassification {
  const msg = err instanceof Error ? err.message : String(err);

  // Check quota first
  if (QUOTA_PATTERNS.some((p) => p.test(msg))) {
    return {
      isRetryable: true,
      isQuota: true,
      userMessage: "OpenRouter quota/rate limit exceeded. Request will be retried.",
    };
  }

  if (NON_RETRYABLE_PATTERNS.some((p) => p.test(msg))) {
    let userMessage = "OpenRouter API error (non-retryable).";
    if (/api.?key|invalid.?key|unauthorized|authentication/i.test(msg)) {
      userMessage = "Invalid OPENROUTER_API_KEY. Check your environment variables.";
    } else if (/\bmodel\b.*\bnot found\b|\bnot found\b.*\bmodel\b/i.test(msg)) {
      userMessage = "Model not found on OpenRouter. Verify OPENROUTER_MODEL is valid.";
    }
    return { isRetryable: false, isQuota: false, userMessage };
  }

  return {
    isRetryable: true,
    isQuota: false,
    userMessage: "Transient OpenRouter error. Request will be retried.",
  };
}

// ─── Config ───────────────────────────────────────────────────────────────────

export interface OpenRouterProviderConfig {
  apiKey: string;
  model: string;
  temperature?: number;
  /** App name for OpenRouter analytics (optional) */
  appName?: string;
  /** Site URL for OpenRouter analytics (optional) */
  siteUrl?: string;
  /** Minimum ms between requests for rate limiting (default 200) */
  rateLimitMs?: number;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export class OpenRouterProvider implements AIProvider {
  private static lastRequestAt = 0;
  private readonly isDev: boolean;

  constructor(private readonly config: OpenRouterProviderConfig) {
    this.isDev = process.env["NODE_ENV"] !== "production";
  }

  async generateText<TParsed = string>(
    input: GenerateTextInput,
  ): Promise<GenerateTextOutput<TParsed>> {
    const retries = input.retries ?? 3;
    const timeoutMs = input.timeoutMs ?? 60_000;
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const result = await withTimeout(
          this.generateOnce<TParsed>(input),
          timeoutMs,
          `OpenRouter request timed out after ${timeoutMs}ms`,
        );
        return result;
      } catch (err) {
        lastError = err;
        const { isRetryable, isQuota, userMessage } = classifyError(err);

        if (this.isDev) {
          console.error(
            `[OpenRouterProvider] attempt ${attempt + 1}/${retries + 1} failed:`,
            err,
          );
        } else {
          console.error(
            `[OpenRouterProvider] ${userMessage} (attempt ${attempt + 1})`,
          );
        }

        if (!isRetryable) {
          throw new AIProviderError(userMessage, err);
        }

        if (attempt < retries) {
          const baseDelay = isQuota
            ? exponentialBackoffDelay(attempt) * 2
            : exponentialBackoffDelay(attempt);
          const jitter = Math.floor(Math.random() * 300);
          await sleep(baseDelay + jitter);
        }
      }
    }

    throw new AIProviderError(
      "OpenRouterProvider exhausted all retries.",
      lastError,
    );
  }

  private async generateOnce<TParsed = string>(
    input: GenerateTextInput,
  ): Promise<GenerateTextOutput<TParsed>> {
    // Cross-instance rate limiting
    const rateLimitMs = this.config.rateLimitMs ?? 200;
    const elapsed = Date.now() - OpenRouterProvider.lastRequestAt;
    if (elapsed < rateLimitMs) {
      await sleep(rateLimitMs - elapsed + Math.floor(Math.random() * 100));
    }

    // Build OpenAI-compatible messages array
    const messages: Array<{ role: string; content: string }> = [];
    if (input.systemPrompt) {
      messages.push({ role: "system", content: input.systemPrompt });
    }
    messages.push({ role: "user", content: input.prompt });

    const requestBody = {
      model: this.config.model,
      messages,
      temperature: input.temperature ?? this.config.temperature ?? 0.2,
      max_tokens: input.maxTokens ?? 4096,
    };

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.config.apiKey}`,
    };

    // Optional: add app identification for OpenRouter analytics
    if (this.config.appName) {
      headers["X-Title"] = this.config.appName;
    }
    if (this.config.siteUrl) {
      headers["HTTP-Referer"] = this.config.siteUrl;
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody),
    });

    OpenRouterProvider.lastRequestAt = Date.now();

    if (!response.ok) {
      let errorBody: string | undefined;
      try {
        errorBody = await response.text();
      } catch {
        errorBody = undefined;
      }

      let errorMessage = `OpenRouter API error: ${response.status} ${response.statusText}`;
      if (errorBody) {
        try {
          const parsed = JSON.parse(errorBody);
          if (parsed.error?.message) {
            errorMessage = `OpenRouter API error: ${parsed.error.message}`;
          }
        } catch {
          // Use raw body if JSON parse fails
          errorMessage = `OpenRouter API error: ${errorBody.slice(0, 200)}`;
        }
      }

      throw new Error(errorMessage);
    }

    const data = await response.json();

    // Extract text from OpenAI-compatible response format
    const rawText = extractTextFromResponse(data);
    const parsed = parseModelText<TParsed>(rawText, input.responseSchema);
    const usage = extractUsage(data);

    return {
      rawText,
      model: this.config.model,
      ...(usage ? { usage } : {}),
      ...(parsed !== undefined ? { parsed } : {}),
    } as GenerateTextOutput<TParsed>;
  }
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractTextFromResponse(data: any): string {
  const choice = data?.choices?.[0];
  if (!choice) {
    throw new AIProviderError("OpenRouter returned no choices in response.");
  }

  const content = choice.message?.content;
  if (typeof content === "string" && content.trim().length > 0) {
    return content.trim();
  }

  throw new AIProviderError(
    `OpenRouter returned empty or invalid content. Finish reason: ${choice.finish_reason ?? "unknown"}`,
  );
}

function extractUsage(data: any): GenerateTextOutput["usage"] | undefined {
  const usage = data?.usage;
  if (!usage) return undefined;

  return {
    inputTokens: usage.prompt_tokens ?? 0,
    outputTokens: usage.completion_tokens ?? 0,
    totalTokens: usage.total_tokens ?? 0,
  };
}
