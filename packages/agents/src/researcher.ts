import type { AIProvider } from "@deep/ai";
import { buildResearcherPrompt } from "./prompts/researcher.prompt";
import {
  researcherInputSchema,
  researcherOutputSchema,
  type ResearcherInput,
  type ResearcherOutput,
} from "./types";

export class ResearcherAgent {
  constructor(private readonly provider: AIProvider) {}

  async research(input: ResearcherInput): Promise<ResearcherOutput> {
    const parsedInput = researcherInputSchema.parse(input);
    const dependencySummary =
      parsedInput.task.dependsOn.length > 0
        ? `Depends on: ${parsedInput.task.dependsOn.join(", ")}`
        : "No dependencies.";
    const result = await this.provider.generateText({
      prompt: buildResearcherPrompt(
        parsedInput.query,
        parsedInput.task.label,
        dependencySummary,
      ),
      systemPrompt: "You are a research analyst. Return precise JSON only.",
      temperature: 0.25,
      maxTokens: 4096,
      retries: 2,
      responseSchema: researcherOutputSchema,
    });

    if (!result.parsed) {
      throw new Error("Researcher did not return a structured response.");
    }

    if (typeof result.parsed !== "object" || result.parsed === null) {
      throw new Error("Researcher returned an invalid structured response.");
    }

    const parsedObj = result.parsed as Record<string, unknown>;
    return researcherOutputSchema.parse({
      ...parsedObj,
      taskId: parsedInput.task.id,
    });
  }
}
