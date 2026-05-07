import { z } from 'zod';

export const roleSchema = z.enum(['user', 'admin', 'researcher', 'operator']);
export const agentKindSchema = z.enum(['planner', 'researcher', 'critic', 'synthesizer']);
export const researchStatusSchema = z.enum([
  'draft',
  'planning',
  'running',
  'critical_review',
  'synthesizing',
  'completed',
  'failed'
]);
export const taskStatusSchema = z.enum(['queued', 'running', 'blocked', 'complete', 'failed']);

export const sourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: z.string().url(),
  excerpt: z.string().min(1),
  publisher: z.string().min(1).optional(),
  confidence: z.number().min(0).max(1),
  publishedAt: z.string().datetime().optional()
});

export const plannerNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  agent: agentKindSchema,
  priority: z.number().int().min(1).max(5),
  status: taskStatusSchema,
  dependsOn: z.array(z.string().min(1)).default([]),
  summary: z.string().min(1).optional(),
  confidence: z.number().min(0).max(1).default(0.5)
});

export const researchGraphSchema = z.object({
  rootQuery: z.string().min(3),
  nodes: z.array(plannerNodeSchema).min(1),
  edges: z.array(
    z.object({
      from: z.string().min(1),
      to: z.string().min(1),
      reason: z.string().min(1)
    })
  )
});

export const agentOutputSchema = z.object({
  id: z.string().min(1),
  researchId: z.string().min(1),
  taskId: z.string().min(1),
  agent: agentKindSchema,
  output: z.string().min(1),
  citations: z.array(sourceSchema),
  confidence: z.number().min(0).max(1),
  createdAt: z.string().datetime()
});

export const researchTaskSchema = z.object({
  id: z.string().min(1),
  researchId: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  agent: agentKindSchema,
  status: taskStatusSchema,
  priority: z.number().int().min(1).max(5),
  dependsOn: z.array(z.string().min(1)).default([]),
  progress: z.number().min(0).max(100).default(0),
  confidence: z.number().min(0).max(1).default(0.5)
});

export const researchSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  query: z.string().min(3),
  status: researchStatusSchema,
  graph: researchGraphSchema,
  synthesis: z.string().optional(),
  citations: z.array(sourceSchema).default([]),
  tokenUsage: z.object({
    input: z.number().int().nonnegative(),
    output: z.number().int().nonnegative(),
    total: z.number().int().nonnegative()
  }),
  durationMs: z.number().int().nonnegative().default(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
});

export const authCredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72)
});

export const authRegisterSchema = authCredentialsSchema.extend({
  name: z.string().min(2).max(120)
});

export const authTokenPairSchema = z.object({
  accessToken: z.string().min(20),
  refreshToken: z.string().min(20),
  expiresIn: z.number().int().positive()
});

export const researchCreateSchema = z.object({
  query: z.string().min(10).max(5000)
});

export const researchProgressSchema = z.object({
  researchId: z.string().min(1),
  step: z.string().min(1),
  message: z.string().min(1),
  percent: z.number().min(0).max(100),
  taskId: z.string().min(1).optional(),
  agent: agentKindSchema.optional(),
  timestamp: z.string().datetime()
});

export const criticUpdateSchema = z.object({
  researchId: z.string().min(1),
  taskId: z.string().min(1),
  verdict: z.enum(['pass', 'revise', 'flag']),
  feedback: z.string().min(1),
  confidence: z.number().min(0).max(1),
  timestamp: z.string().datetime()
});

export const researchCompleteSchema = z.object({
  researchId: z.string().min(1),
  synthesis: z.string().min(1),
  citations: z.array(sourceSchema),
  durationMs: z.number().int().nonnegative(),
  tokenUsage: z.object({
    input: z.number().int().nonnegative(),
    output: z.number().int().nonnegative(),
    total: z.number().int().nonnegative()
  }),
  timestamp: z.string().datetime()
});

export const socketEventPayloadSchema = z.discriminatedUnion('event', [
  z.object({ event: z.literal('research:started'), data: z.object({ researchId: z.string().min(1), query: z.string().min(3) }) }),
  z.object({ event: z.literal('research:planning'), data: researchProgressSchema }),
  z.object({ event: z.literal('research:task-progress'), data: researchProgressSchema }),
  z.object({ event: z.literal('research:task-complete'), data: researchProgressSchema }),
  z.object({ event: z.literal('research:critic-update'), data: criticUpdateSchema }),
  z.object({ event: z.literal('research:completed'), data: researchCompleteSchema }),
  z.object({ event: z.literal('research:error'), data: z.object({ researchId: z.string().min(1), message: z.string().min(1), timestamp: z.string().datetime() }) })
]);

export type Source = z.infer<typeof sourceSchema>;
export type PlannerNode = z.infer<typeof plannerNodeSchema>;
export type ResearchGraph = z.infer<typeof researchGraphSchema>;
export type AgentOutput = z.infer<typeof agentOutputSchema>;
export type ResearchTask = z.infer<typeof researchTaskSchema>;
export type ResearchRecord = z.infer<typeof researchSchema>;
export type AuthCredentials = z.infer<typeof authCredentialsSchema>;
export type AuthRegister = z.infer<typeof authRegisterSchema>;
export type AuthTokenPair = z.infer<typeof authTokenPairSchema>;
export type ResearchCreateInput = z.infer<typeof researchCreateSchema>;
export type ResearchProgress = z.infer<typeof researchProgressSchema>;
export type CriticUpdate = z.infer<typeof criticUpdateSchema>;
export type ResearchComplete = z.infer<typeof researchCompleteSchema>;
