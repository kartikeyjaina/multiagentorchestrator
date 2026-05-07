import type { z } from 'zod';

export type GenerateTextInput = {
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  responseSchema?: z.ZodTypeAny;
  timeoutMs?: number;
  retries?: number;
};

export type GenerateTextOutput<TParsed = string> = {
  rawText: string;
  parsed?: TParsed;
  model: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
};

export interface AIProvider {
  generateText<TParsed = string>(input: GenerateTextInput): Promise<GenerateTextOutput<TParsed>>;
}
