import { z } from "zod";

const webEnvSchema = z.object({
  NEXT_PUBLIC_SERVER_URL: z.string().url(),
  NEXT_PUBLIC_SOCKET_URL: z.string().url(),
});

export const webEnv = webEnvSchema.parse({
  NEXT_PUBLIC_SERVER_URL:
    process.env.NEXT_PUBLIC_SERVER_URL ?? "http://localhost:4000",
  NEXT_PUBLIC_SOCKET_URL:
    process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000",
});
