import type {
  Prisma,
  Research,
  ResearchTask,
  Session,
  User,
} from "@prisma/client";
import { prisma } from "./client";

// Simple in-memory fallback stores for development (used when Prisma calls fail)
const mem: {
  users: User[];
  sessions: Session[];
  researches: Research[];
  tasks: ResearchTask[];
  // agent outputs and sources are stored as any for simplicity
  outputs: any[];
  sources: any[];
} = {
  users: [],
  sessions: [],
  researches: [],
  tasks: [],
  outputs: [],
  sources: [],
};

async function tryOrFallback<T>(
  fn: () => Promise<T>,
  fallback: () => Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    // On any Prisma or DB error, use fallback store
    return await fallback();
  }
}

export const userRepository = {
  findByEmail: (email: string) =>
    tryOrFallback(
      () => prisma.user.findUnique({ where: { email } }),
      async () => mem.users.find((u) => u.email === email) ?? (null as any),
    ),
  findById: (id: string) =>
    tryOrFallback(
      () => prisma.user.findUnique({ where: { id } }),
      async () => mem.users.find((u) => u.id === id) ?? (null as any),
    ),
  create: (data: Prisma.UserCreateInput) =>
    tryOrFallback(
      () => prisma.user.create({ data }),
      async () => {
        const id = (data as any).id ?? String(Date.now());
        const user = {
          id,
          email: (data as any).email,
          name: (data as any).name,
          passwordHash: (data as any).passwordHash,
        } as unknown as User;
        mem.users.push(user);
        return user as any;
      },
    ),
  updateRefreshTokenHash: (id: string, refreshTokenHash: string | null) =>
    tryOrFallback(
      () => prisma.user.update({ where: { id }, data: { refreshTokenHash } }),
      async () => {
        const u = mem.users.find((x) => x.id === id);
        if (u) {
          (u as any).refreshTokenHash = refreshTokenHash;
        }
        return u as any;
      },
    ),
};

export const researchRepository = {
  create: (data: Prisma.ResearchCreateInput) =>
    tryOrFallback(
      () => prisma.research.create({ data }),
      async () => {
        const id = (data as any).id ?? String(Date.now());
        const r = {
          id,
          ...(data as any),
          createdAt: new Date(),
          updatedAt: new Date(),
        } as unknown as Research;
        mem.researches.push(r);
        return r as any;
      },
    ),
  findById: (id: string) =>
    tryOrFallback(
      () =>
        prisma.research.findUnique({
          where: { id },
          include: { tasks: true, outputs: true, sources: true, user: true },
        }),
      async () => mem.researches.find((r) => r.id === id) as any,
    ),
  findByUserId: (userId: string) =>
    tryOrFallback(
      () =>
        prisma.research.findMany({
          where: { userId },
          orderBy: { updatedAt: "desc" },
        }),
      async () =>
        mem.researches.filter((r) => (r as any).userId === userId) as any,
    ),
  updateStatus: (id: string, status: Research["status"]) =>
    tryOrFallback(
      () => prisma.research.update({ where: { id }, data: { status } }),
      async () => {
        const r = mem.researches.find((x) => x.id === id);
        if (r) {
          (r as any).status = status;
          (r as any).updatedAt = new Date();
        }
        return r as any;
      },
    ),
  updateSynthesis: (
    id: string,
    synthesis: string,
    citations: any,
    tokenUsage: any,
    durationMs: number,
  ) =>
    tryOrFallback(
      () =>
        prisma.research.update({
          where: { id },
          data: {
            synthesis,
            citations: citations as any,
            tokenUsage: tokenUsage as any,
            durationMs,
            status: "completed",
          },
        }),
      async () => {
        const r = mem.researches.find((x) => x.id === id);
        if (r) {
          (r as any).synthesis = synthesis;
          (r as any).citations = citations;
          (r as any).tokenUsage = tokenUsage;
          (r as any).durationMs = durationMs;
          (r as any).status = "completed";
        }
        return r as any;
      },
    ),
};

export const sessionRepository = {
  create: (data: Prisma.SessionCreateInput) =>
    tryOrFallback(
      () => prisma.session.create({ data }),
      async () => {
        const id = String(Date.now()) + Math.random().toString(36).slice(2);
        const s: any = {
          id,
          userId: (data as any).user?.connect?.id ?? (data as any).userId,
          refreshTokenHash: (data as any).refreshTokenHash,
          revokedAt: null,
          expiresAt: (data as any).expiresAt,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        mem.sessions.push(s);
        return s as any;
      },
    ),
  updateRefreshTokenHash: (id: string, refreshTokenHash: string) =>
    tryOrFallback(
      () =>
        prisma.session.update({ where: { id }, data: { refreshTokenHash } }),
      async () => {
        const s = mem.sessions.find((x) => x.id === id);
        if (s) {
          (s as any).refreshTokenHash = refreshTokenHash;
          (s as any).updatedAt = new Date();
        }
        return s as any;
      },
    ),
  findActiveByUserId: (userId: string) =>
    tryOrFallback(
      () =>
        prisma.session.findMany({
          where: { userId, revokedAt: null },
        }),
      async () =>
        mem.sessions.filter((s) => s.userId === userId && !s.revokedAt) as any,
    ),
  revokeById: (id: string) =>
    tryOrFallback(
      () =>
        prisma.session.update({
          where: { id },
          data: { revokedAt: new Date() },
        }),
      async () => {
        const s = mem.sessions.find((x) => x.id === id);
        if (s) {
          (s as any).revokedAt = new Date();
          (s as any).updatedAt = new Date();
        }
        return s as any;
      },
    ),
  revokeByUserId: (userId: string) =>
    tryOrFallback(
      () =>
        prisma.session.updateMany({
          where: { userId },
          data: { revokedAt: new Date() },
        }),
      async () => {
        const found = mem.sessions.filter((x) => x.userId === userId);
        found.forEach((f) => {
          (f as any).revokedAt = new Date();
          (f as any).updatedAt = new Date();
        });
        return { count: found.length } as any;
      },
    ),
};

export const researchTaskRepository = {
  createMany: (data: Prisma.ResearchTaskCreateManyInput[]) =>
    tryOrFallback(
      () => prisma.researchTask.createMany({ data }),
      async () => {
        const created = data.map((d: any) => {
          const t = {
            id: String(Date.now()) + Math.random().toString(36).slice(2),
            ...(d as any),
            createdAt: new Date(),
            updatedAt: new Date(),
          } as any;
          mem.tasks.push(t);
          return t;
        });
        return { count: created.length } as any;
      },
    ),
  findByResearchId: (researchId: string) =>
    tryOrFallback(
      () =>
        prisma.researchTask.findMany({
          where: { researchId },
          orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
        }),
      async () => mem.tasks.filter((t) => t.researchId === researchId) as any,
    ),
  updateStatus: (
    id: string,
    status: ResearchTask["status"],
    progress = 0,
    confidence?: number,
  ) =>
    tryOrFallback(
      () =>
        prisma.researchTask.update({
          where: { id },
          data: {
            status,
            progress,
            ...(confidence !== undefined ? { confidence } : {}),
          },
        }),
      async () => {
        const t = mem.tasks.find((x) => x.id === id);
        if (t) {
          t.status = status;
          t.progress = progress;
          if (confidence !== undefined) t.confidence = confidence;
        }
        return t as any;
      },
    ),
};

export const agentOutputRepository = {
  create: (data: Prisma.AgentOutputCreateInput) =>
    tryOrFallback(
      () => prisma.agentOutput.create({ data }),
      async () => {
        const o = {
          id: String(Date.now()) + Math.random().toString(36).slice(2),
          ...(data as any),
          createdAt: new Date(),
        };
        mem.outputs.push(o);
        return o as any;
      },
    ),
  findByResearchId: (researchId: string) =>
    tryOrFallback(
      () =>
        prisma.agentOutput.findMany({
          where: { researchId },
          orderBy: { createdAt: "asc" },
        }),
      async () => mem.outputs.filter((o) => o.researchId === researchId) as any,
    ),
};

export const sourceRepository = {
  createMany: (data: Prisma.SourceCreateManyInput[]) =>
    tryOrFallback(
      () => prisma.source.createMany({ data }),
      async () => {
        const created = data.map((d: any) => ({
          id: String(Date.now()) + Math.random().toString(36).slice(2),
          ...(d as any),
        }));
        mem.sources.push(...created);
        return { count: created.length } as any;
      },
    ),
  findByResearchId: (researchId: string) =>
    tryOrFallback(
      () => prisma.source.findMany({ where: { researchId } }),
      async () => mem.sources.filter((s) => s.researchId === researchId) as any,
    ),
};
