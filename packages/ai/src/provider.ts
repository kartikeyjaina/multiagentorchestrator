/**
 * GeminiProvider — public-facing class used throughout the app.
 *
 * Previously contained a hand-rolled REST/fetch implementation that targeted
 * the v1beta Gemini endpoint directly. That approach broke when Google updated
 * model routing and API versioning.
 *
 * Now delegates to LangChainProvider which uses @langchain/google-genai
 * (backed by the official Google Generative AI SDK) for correct, stable
 * model resolution and transport.
 *
 * All existing call sites (research.service.ts, research-chat.service.ts,
 * orchestrator, agents) continue to work without modification because the
 * external interface — constructor signature and generateText() — is unchanged.
 */

import type { AIProvider, GenerateTextInput, GenerateTextOutput } from "./types";
import { LangChainProvider, type LangChainProviderConfig } from "./langchain-provider";

export interface GeminiProviderConfig {
  apiKey: string;
  model: string;
  temperature?: number;
  /** Minimum ms between requests for cross-instance rate limiting (default 500). */
  rateLimitMs?: number;
  /**
   * @deprecated No longer used. The SDK handles endpoint routing internally.
   * Kept in the interface so existing instantiation code does not need changes.
   */
  baseUrl?: string;
  /**
   * @deprecated No longer used. The SDK manages its own HTTP transport.
   * Kept in the interface so existing instantiation code does not need changes.
   */
  fetchImpl?: typeof fetch;
}

export class GeminiProvider implements AIProvider {
  private readonly delegate: LangChainProvider;

  constructor(config: GeminiProviderConfig) {
    const delegateConfig: LangChainProviderConfig = {
      apiKey: config.apiKey,
      model: config.model,
    };
    if (config.temperature !== undefined) delegateConfig.temperature = config.temperature;
    if (config.rateLimitMs !== undefined) delegateConfig.rateLimitMs = config.rateLimitMs;

    this.delegate = new LangChainProvider(delegateConfig);
  }

  generateText<TParsed = string>(
    input: GenerateTextInput,
  ): Promise<GenerateTextOutput<TParsed>> {
    return this.delegate.generateText<TParsed>(input);
  }
}
