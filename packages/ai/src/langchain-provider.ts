/**
 * GeminiSDKProvider — internal implementation used by GeminiProvider.
 *
 * Uses @google/generative-ai (the official Google SDK) directly.
 * This replaces both the old hand-rolled REST/fetch approach (which broke on
 * v1beta model routing) and the @langchain/google-genai wrapper (which silently
 * hangs when its own @google/generative-ai peer dep is not resolved in scope).
 *
 * The class is exported as LangChainProvider to preserve the import contract
 * in provider.ts without requiring any other file changes.
 */

import {
  GoogleGenerativeAI,
  HarmBlockThreshold,
  HarmCategory,
  type GenerateContentResult,
} from "@google/generative-ai";
import type { AIProvider, GenerateTextInput, GenerateTextOutput } from "./types";
import {
  AIProviderError,
  exponentialBackoffDelay,
  parseModelText,
  withTimeout,
} from "./utils";

// ─── Error classification ─────────────────────────────────────────────────────

// IMPORTANT: quota/rate-limit patterns must be checked FIRST because quota
// error messages from Google often contain words like "not found" in metric
// names (e.g. "GenerateRequestsPerDayPerProjectPerModel-FreeTier not found").
// Checking quota first prevents misclassification as non-retryable.
const QUOTA_PATTERNS: RegExp[] = [
  /quota/i,
  /resource.?exhausted/i,
  /rate.?limit/i,
  /too.?many.?requests/i,
  /free.?tier/i,
  /429/,
];

// Only checked after confirming it's NOT a quota error.
const NON_RETRYABLE_PATTERNS: RegExp[] = [
  /api.?key/i,
  /invalid.?key/i,
  /permission.?denied/i,
  /unauthenticated/i,
  /\bmodel\b.*\bnot found\b/i,
  /\bnot found\b.*\bmodel\b/i,
  /invalid.?argument/i,
  /billing/i,
  /project.?not.?found/i,
];

interface ErrorClassification {
  isRetryable: boolean;
  isQuota: boolean;
  userMessage: string;
}

function classifyError(err: unknown): ErrorClassification {
  const msg = err instanceof Error ? err.message : String(err);

  // Check quota/rate-limit FIRST — these messages often contain words that
  // would match non-retryable patterns (e.g. metric names with "not found").
  if (QUOTA_PATTERNS.some((p) => p.test(msg))) {
    return {
      isRetryable: true,
      isQuota: true,
      userMessage: "AI provider quota exceeded. Request will be retried.",
    };
  }

  if (NON_RETRYABLE_PATTERNS.some((p) => p.test(msg))) {
    let userMessage = "AI provider error (non-retryable).";
    if (/api.?key|invalid.?key|unauthenticated/i.test(msg)) {
      userMessage =
        "Invalid or missing GEMINI_API_KEY. Check your environment variables.";
    } else if (/\bmodel\b.*\bnot found\b|\bnot found\b.*\bmodel\b/i.test(msg)) {
      userMessage =
        "Gemini model not found. Verify GEMINI_MODEL is a valid model name (e.g. gemini-2.0-flash).";
    } else if (/billing/i.test(msg)) {
      userMessage =
        "Gemini billing not enabled. Enable billing for your Google Cloud project.";
    } else if (/permission.?denied/i.test(msg)) {
      userMessage =
        "Permission denied. Ensure the API key has access to the Generative Language API.";
    }
    return { isRetryable: false, isQuota: false, userMessage };
  }

  return {
    isRetryable: true,
    isQuota: false,
    userMessage: "Transient AI provider error. Request will be retried.",
  };
}

// ─── Config ───────────────────────────────────────────────────────────────────

export interface LangChainProviderConfig {
  apiKey: string;
  model: string;
  temperature?: number;
  /** Minimum ms between requests for cross-instance rate limiting (default 500). */
  rateLimitMs?: number;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

/**
 * Named LangChainProvider for import compatibility with provider.ts.
 * Internally uses @google/generative-ai directly — no LangChain dependency.
 */
export class LangChainProvider implements AIProvider {
  private static lastRequestAt = 0;

  private readonly client: GoogleGenerativeAI;
  private readonly isDev: boolean;

  constructor(private readonly config: LangChainProviderConfig) {
    this.isDev = process.env["NODE_ENV"] !== "production";
    this.client = new GoogleGenerativeAI(config.apiKey);
  }

  // ── Public interface ──────────────────────────────────────────────────────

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
          `Gemini request timed out after ${timeoutMs}ms`,
        );
        return result;
      } catch (err) {
        lastError = err;
        const { isRetryable, isQuota, userMessage } = classifyError(err);

        if (this.isDev) {
          console.error(
            `[GeminiSDKProvider] attempt ${attempt + 1}/${retries + 1} failed:`,
            err,
          );
        } else {
          console.error(
            `[GeminiSDKProvider] ${userMessage} (attempt ${attempt + 1})`,
          );
        }

        if (!isRetryable) {
          throw new AIProviderError(userMessage, err);
        }

        if (attempt < retries) {
          const baseDelay = isQuota
            ? (extractRetryAfterMs(err) ?? exponentialBackoffDelay(attempt) * 2)
            : exponentialBackoffDelay(attempt);
          const jitter = Math.floor(Math.random() * 300);
          await sleep(baseDelay + jitter);
        }
      }
    }

    throw new AIProviderError(
      "GeminiSDKProvider exhausted all retries.",
      lastError,
    );
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private async generateOnce<TParsed = string>(
    input: GenerateTextInput,
  ): Promise<GenerateTextOutput<TParsed>> {
    // Cross-instance rate limiting
    const rateLimitMs = this.config.rateLimitMs ?? 500;
    const elapsed = Date.now() - LangChainProvider.lastRequestAt;
    if (elapsed < rateLimitMs) {
      await sleep(rateLimitMs - elapsed + Math.floor(Math.random() * 100));
    }

    const model = this.client.getGenerativeModel({
      model: this.config.model,
      // Permissive safety settings — let the application layer decide
      safetySettings: [
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
        },
        {
          category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
        },
        {
          category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
        },
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
        },
      ],
      generationConfig: {
        temperature: input.temperature ?? this.config.temperature ?? 0.2,
        maxOutputTokens: input.maxTokens ?? 4096,
      },
      ...(input.systemPrompt
        ? { systemInstruction: input.systemPrompt }
        : {}),
    });

    let result: GenerateContentResult;
    try {
      result = await model.generateContent(input.prompt);
    } catch (err) {
      // Preserve the original SDK error object so classifyError and
      // extractRetryAfterMs can read errorDetails, status, etc.
      // Just re-throw directly — the message already contains full context.
      throw err;
    }

    LangChainProvider.lastRequestAt = Date.now();

    const rawText = extractText(result);
    const parsed = parseModelText<TParsed>(rawText, input.responseSchema);
    const usage = extractUsage(result);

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

function extractText(result: GenerateContentResult): string {
  try {
    const text = result.response.text();
    if (typeof text === "string" && text.trim().length > 0) {
      return text.trim();
    }
  } catch {
    // fall through to manual extraction
  }

  // Manual fallback: walk candidates → content → parts
  const candidates = result.response.candidates ?? [];
  const parts = candidates.flatMap((c) => c.content?.parts ?? []);
  const text = parts
    .map((p) => ("text" in p ? String(p.text) : ""))
    .join("\n")
    .trim();

  if (text.length === 0) {
    // Check finish reason for a useful error message
    const reason = candidates[0]?.finishReason;
    throw new AIProviderError(
      `Gemini returned no text content. finishReason: ${reason ?? "unknown"}`,
    );
  }

  return text;
}

function extractUsage(
  result: GenerateContentResult,
): GenerateTextOutput["usage"] | undefined {
  const meta = result.response.usageMetadata;
  if (!meta) return undefined;
  return {
    inputTokens: meta.promptTokenCount ?? 0,
    outputTokens: meta.candidatesTokenCount ?? 0,
    totalTokens: meta.totalTokenCount ?? 0,
  };
}

function extractRetryAfterMs(err: unknown): number | undefined {
  if (!(err instanceof Error)) return undefined;

  // 1. SDK errorDetails array: [{ "@type": "...RetryInfo", "retryDelay": "9s" }]
  const errorDetails = (err as any).errorDetails;
  if (Array.isArray(errorDetails)) {
    for (const detail of errorDetails) {
      if (
        typeof detail?.["@type"] === "string" &&
        detail["@type"].includes("RetryInfo") &&
        detail.retryDelay
      ) {
        const match = String(detail.retryDelay).match(/(\d+(?:\.\d+)?)\s*s/);
        if (match) return Math.ceil(Number(match[1])) * 1000;
      }
    }
  }

  // 2. Embedded in the error message: "Please retry in 9.5s"
  const msgMatch = err.message.match(/retry.{0,30}?(\d+(?:\.\d+)?)\s*s/i);
  if (msgMatch) return Math.ceil(Number(msgMatch[1])) * 1000;

  // 3. Cause chain
  const cause = (err as any).cause;
  if (cause && typeof cause === "object") {
    const v = cause.retryAfterMs ?? cause.retryAfter;
    if (typeof v === "number") return v;
  }

  return undefined;
}
