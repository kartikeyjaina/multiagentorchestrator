# Deep Research Platform (Minimal Deliverable)

This workspace contains a monorepo for the Deep Research Platform (server, web, packages).

Quick start (development):

1. Install dependencies via Corepack+pnpm:

```powershell
corepack enable
corepack pnpm install
```

2. Start the server:

```powershell
corepack pnpm --filter @deep/server run dev
```

3. Start the web app (in a separate terminal):

```powershell
corepack pnpm --filter @deep/web run dev
```

Seeding sample data (optional):

1. Ensure the server is running (see step 2).
2. Run the seed script:

```powershell
node scripts/seed-sample.js
```

The script will register a demo user (if missing), log in, and create several sample researches using the running server. The server falls back to an in-memory store when a MongoDB instance is not available, so this works for quick demos.

# Deep Research Platform

A production-grade monorepo for an AI deep research operating system with a Next.js frontend, Express backend, shared schemas, AI provider abstractions, and a multi-agent orchestration layer.

## Structure

- `apps/web` - Next.js App Router frontend
- `apps/server` - Express + Socket.IO backend
- `packages/shared` - Zod schemas, event contracts, and shared types
- `packages/agents` - Planner, researcher, critic, and synthesizer orchestration
- `packages/ai` - Provider abstraction and Gemini integration
- `packages/db` - Prisma schema and repository layer
- `packages/ui` - Reusable design system components
- `packages/config` - Environment validation and runtime config helpers

## Scripts

- `pnpm dev`
- `pnpm build`

## Notes

The codebase is intentionally structured for production-like maintainability and extensibility. The backend is monolithic but layered, and the frontend emphasizes a premium research-product UX.
