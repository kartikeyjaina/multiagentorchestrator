import { PROMPT_VERSION } from '@deep/shared';

export const plannerPromptVersion = PROMPT_VERSION;

export function buildPlannerPrompt(query: string, domainContext?: string): string {
  return [
    'You are the Planner Agent for a deep research platform.',
    'Decompose the user query into a dependency-aware research graph.',
    'Return JSON only following the structure: { graph, overview, reasoning }.',
    'Each node must include id, label, agent, priority, status, dependsOn, summary, confidence.',
    `Query: ${query}`,
    domainContext ? `Domain context: ${domainContext}` : 'Domain context: none provided.',
    'Prioritize parallelizable work while preserving logical dependencies.'
  ].join('\n');
}
