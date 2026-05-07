import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../../.env') });

type RawEnv = Record<string, string | undefined>;

type ProcessLike = {
  env?: RawEnv;
};

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  SERVER_PORT: z.coerce.number().int().positive().default(4000),
  WEB_URL: z.string().url(),
  SERVER_URL: z.string().url(),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),

  // OpenRouter (primary provider)
  OPENROUTER_API_KEY: z.string().min(1),
  OPENROUTER_MODEL: z.string().min(1).default('google/gemini-2.0-flash-001'),

  // Gemini direct (kept for fallback / legacy, now optional)
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().min(1).default('gemini-2.0-flash'),

  SOCKET_CORS_ORIGIN: z.string().url()
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(rawEnv: RawEnv = ((globalThis as { process?: ProcessLike }).process?.env ?? {})): AppEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const issues = result.error.issues.map((issue: { path: Array<string | number>; message: string }) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  return result.data;
}

export const env = loadEnv();
