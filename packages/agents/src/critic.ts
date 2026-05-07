import type { AIProvider } from '@deep/ai';
import { buildCriticPrompt } from './prompts/critic.prompt';
import { criticInputSchema, criticOutputSchema, type CriticInput, type CriticOutput } from './types';

export class CriticAgent {
  constructor(private readonly provider: AIProvider) {}

  async critique(input: CriticInput): Promise<CriticOutput> {
    const parsedInput = criticInputSchema.parse(input);
    const result = await this.provider.generateText({
      prompt: `${buildCriticPrompt(parsedInput.query)}\n\nFindings: ${JSON.stringify(parsedInput.findings, null, 2)}`,
      systemPrompt: 'You are an adversarial critic and fact checker. Return valid JSON only.',
      temperature: 0.1,
      maxTokens: 3072,
      retries: 2,
      responseSchema: criticOutputSchema
    });

    if (!result.parsed) {
      throw new Error('Critic did not return a structured response.');
    }

    return criticOutputSchema.parse(result.parsed);
  }
}
