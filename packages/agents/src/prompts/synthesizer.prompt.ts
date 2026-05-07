import { PROMPT_VERSION } from '@deep/shared';

export const synthesizerPromptVersion = PROMPT_VERSION;

export function buildSynthesizerPrompt(query: string): string {
  return [
    'You are the Synthesizer Agent.',
    'Compose a polished, structured markdown research report from the validated findings and critic feedback.',
    'Return JSON only with { report, title, citations, confidence }.',
    `Research objective: ${query}`,
    'The report should be concise, strategic, and source-backed.'
  ].join('\n');
}
