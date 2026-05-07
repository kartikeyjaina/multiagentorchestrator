import { env } from './index';

export const runtimeConfig = {
  nodeEnv: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  serverPort: env.SERVER_PORT,
  webUrl: env.WEB_URL,
  serverUrl: env.SERVER_URL,
  socketCorsOrigin: env.SOCKET_CORS_ORIGIN,
  // OpenRouter (primary)
  openRouterModel: env.OPENROUTER_MODEL,
  // Gemini direct (legacy/fallback)
  geminiModel: env.GEMINI_MODEL,
} as const;
