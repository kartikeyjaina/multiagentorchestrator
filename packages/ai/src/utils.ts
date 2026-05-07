import { z } from "zod";

export class AIProviderError extends Error {
  override name = "AIProviderError";
  override readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.cause = cause;
  }
}

export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<T>((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new AIProviderError(timeoutMessage)),
      timeoutMs,
    );
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  });
}

export function parseModelText<T>(
  text: string,
  schema?: z.ZodTypeAny,
): T | undefined {
  if (!schema) {
    return undefined;
  }

  const parsed = schema.safeParse(JSON.parse(extractJsonBlock(text)));
  if (!parsed.success) {
    throw new AIProviderError(
      `Unable to parse structured model response: ${parsed.error.message}`,
    );
  }

  return parsed.data as T;
}

export function extractJsonBlock(text: string): string {
  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const objectMatch = text.match(/\{[\s\S]*\}/);
  if (objectMatch?.[0]) {
    return objectMatch[0].trim();
  }

  throw new AIProviderError("Model response did not include JSON content.");
}

export function exponentialBackoffDelay(attempt: number): number {
  return Math.min(1000 * 2 ** attempt, 8000);
}
