import { z } from 'zod';
import type { AIProvider } from '@deep/ai';
import { buildPlannerPrompt } from './prompts/planner.prompt';
import { plannerInputSchema, plannerOutputSchema, type PlannerInput, type PlannerOutput } from './types';

export class PlannerAgent {
  constructor(private readonly provider: AIProvider) {}

  async plan(input: PlannerInput): Promise<PlannerOutput> {
    const parsedInput = plannerInputSchema.parse(input);
    const result = await this.provider.generateText({
      prompt: buildPlannerPrompt(parsedInput.query, parsedInput.domainContext),
      systemPrompt: 'You are a deterministic planner that outputs valid JSON only.',
      temperature: 0.15,
      maxTokens: 4096,
      retries: 2,
      responseSchema: plannerOutputSchema
    });

    if (!result.parsed) {
      throw new Error('Planner did not return a structured response.');
    }

    return plannerOutputSchema.parse(result.parsed);
  }
}
