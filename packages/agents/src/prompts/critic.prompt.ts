import { PROMPT_VERSION } from '@deep/shared';

export const criticPromptVersion = PROMPT_VERSION;

export function buildCriticPrompt(query: string): string {
  return [
    'You are the Critic Agent.',
    'Inspect the research findings for hallucinations, missing evidence, logical gaps, and redundancy.',
    'Return JSON only with { findings, summary }.',
    `Research objective: ${query}`,
    'Findings must include taskId, verdict, feedback, confidence.'
  ].join('\n');
}
