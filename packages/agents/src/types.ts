import { z } from 'zod';
import { agentKindSchema, plannerNodeSchema, researchGraphSchema, sourceSchema } from '@deep/shared';

export const plannerInputSchema = z.object({
  query: z.string().min(10),
  domainContext: z.string().optional()
});

export const researcherInputSchema = z.object({
  query: z.string().min(10),
  task: plannerNodeSchema,
  graph: researchGraphSchema
});

export const criticInputSchema = z.object({
  query: z.string().min(10),
  findings: z.array(
    z.object({
      taskId: z.string().min(1),
      summary: z.string().min(1),
      confidence: z.number().min(0).max(1),
      citations: z.array(sourceSchema)
    })
  )
});

export const synthesizerInputSchema = z.object({
  query: z.string().min(10),
  findings: z.array(
    z.object({
      taskId: z.string().min(1),
      summary: z.string().min(1),
      confidence: z.number().min(0).max(1),
      citations: z.array(sourceSchema)
    })
  ),
  criticNotes: z.array(
    z.object({
      taskId: z.string().min(1),
      verdict: z.enum(['pass', 'revise', 'flag']),
      feedback: z.string().min(1)
    })
  )
});

export type PlannerInput = z.infer<typeof plannerInputSchema>;
export type ResearcherInput = z.infer<typeof researcherInputSchema>;
export type CriticInput = z.infer<typeof criticInputSchema>;
export type SynthesizerInput = z.infer<typeof synthesizerInputSchema>;

export const plannerOutputSchema = z.object({
  graph: researchGraphSchema,
  overview: z.string().min(1),
  reasoning: z.array(z.string().min(1))
});

export const researcherOutputSchema = z.object({
  taskId: z.string().min(1),
  summary: z.string().min(1),
  details: z.string().min(1),
  citations: z.array(sourceSchema),
  confidence: z.number().min(0).max(1),
  notes: z.array(z.string().min(1))
});

export const criticOutputSchema = z.object({
  findings: z.array(
    z.object({
      taskId: z.string().min(1),
      verdict: z.enum(['pass', 'revise', 'flag']),
      feedback: z.string().min(1),
      confidence: z.number().min(0).max(1)
    })
  ),
  summary: z.string().min(1)
});

export const synthesizerOutputSchema = z.object({
  report: z.string().min(1),
  title: z.string().min(1),
  citations: z.array(sourceSchema),
  confidence: z.number().min(0).max(1)
});

export type PlannerOutput = z.infer<typeof plannerOutputSchema>;
export type ResearcherOutput = z.infer<typeof researcherOutputSchema>;
export type CriticOutput = z.infer<typeof criticOutputSchema>;
export type SynthesizerOutput = z.infer<typeof synthesizerOutputSchema>;
export type AgentKind = z.infer<typeof agentKindSchema>;
