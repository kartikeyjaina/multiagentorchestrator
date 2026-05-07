import type { AIProvider } from '@deep/ai';
import { buildSynthesizerPrompt } from './prompts/synthesizer.prompt';
import { synthesizerInputSchema, synthesizerOutputSchema, type SynthesizerInput, type SynthesizerOutput } from './types';

export class SynthesizerAgent {
  constructor(private readonly provider: AIProvider) {}

  async synthesize(input: SynthesizerInput): Promise<SynthesizerOutput> {
    const parsedInput = synthesizerInputSchema.parse(input);
    const result = await this.provider.generateText({
      prompt: `${buildSynthesizerPrompt(parsedInput.query)}\n\nFindings: ${JSON.stringify(parsedInput.findings, null, 2)}\n\nCritic notes: ${JSON.stringify(parsedInput.criticNotes, null, 2)}`,
      systemPrompt: 'You are a senior analyst synthesizing a polished markdown brief. JSON only.',
      temperature: 0.2,
      maxTokens: 4096,
      retries: 2,
      responseSchema: synthesizerOutputSchema
    });

    if (!result.parsed) {
      throw new Error('Synthesizer did not return a structured response.');
    }

    return synthesizerOutputSchema.parse(result.parsed);
  }
}
