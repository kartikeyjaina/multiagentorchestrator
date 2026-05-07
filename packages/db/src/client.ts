import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.prisma ??
  new PrismaClient({
    log: ["error", "warn"],
  });

const nodeEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } })
  .process?.env?.NODE_ENV;

if (nodeEnv !== "production") {
  globalThis.prisma = prisma;
}
