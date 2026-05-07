import { PROMPT_VERSION } from '@deep/shared';

export const researcherPromptVersion = PROMPT_VERSION;

export function buildResearcherPrompt(query: string, taskLabel: string, dependencySummary: string): string {
  return [
    'You are a Research Agent.',
    'Investigate the task thoroughly and return JSON only.',
    'Structure: { taskId, summary, details, citations, confidence, notes }.',
    `Research objective: ${query}`,
    `Task: ${taskLabel}`,
    `Dependency context: ${dependencySummary}`,
    'Prefer verifiable claims and explicit source citations.'
  ].join('\n');
}
