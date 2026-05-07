import type {
  PlannerOutput,
  ResearcherOutput,
  CriticOutput,
  SynthesizerOutput,
} from "./types";
import { PlannerAgent } from "./planner";
import { ResearcherAgent } from "./researcher";
import { CriticAgent } from "./critic";
import { SynthesizerAgent } from "./synthesizer";
import type { ResearchGraph } from "@deep/shared";
import type { AIProvider } from "@deep/ai";

export type ResearchOrchestrationInput = {
  query: string;
  domainContext?: string;
};

export type ResearchOrchestrationResult = {
  plan: PlannerOutput;
  findings: ResearcherOutput[];
  critique: CriticOutput;
  synthesis: SynthesizerOutput;
};

export type ResearchOrchestrationHooks = {
  onPlanning?: (message: string, percent: number) => void | Promise<void>;
  onTaskProgress?: (
    taskId: string,
    message: string,
    percent: number,
  ) => void | Promise<void>;
  onCritic?: (message: string) => void | Promise<void>;
  onCompleted?: (message: string) => void | Promise<void>;
};

export class ResearchOrchestrator {
  constructor(private readonly provider: AIProvider) {}

  async execute(
    input: ResearchOrchestrationInput,
    hooks: ResearchOrchestrationHooks = {},
  ): Promise<ResearchOrchestrationResult> {
    const planner = new PlannerAgent(this.provider);
    const researcher = new ResearcherAgent(this.provider);
    const critic = new CriticAgent(this.provider);
    const synthesizer = new SynthesizerAgent(this.provider);

    await hooks.onPlanning?.("Planning research graph", 5);
    const plan = await planner.plan(input);
    const tasks = plan.graph.nodes.filter(
      (node: PlannerOutput["graph"]["nodes"][number]) =>
        node.agent === "researcher",
    );
    await hooks.onPlanning?.(`Planned ${plan.graph.nodes.length} nodes`, 20);

    const findings = await Promise.all(
      tasks.map((task: PlannerOutput["graph"]["nodes"][number]) =>
        Promise.resolve(
          hooks.onTaskProgress?.(task.id, `Starting ${task.label}`, 25),
        )
          .then(() =>
            researcher.research({
              query: input.query,
              task,
              graph: plan.graph,
            }),
          )
          .then(async (finding) => {
            await hooks.onTaskProgress?.(
              task.id,
              `Completed ${task.label}`,
              75,
            );
            return finding;
          }),
      ),
    );

    await hooks.onPlanning?.("Running critic analysis", 80);
    const critique = await critic.critique({
      query: input.query,
      findings: findings.map((finding: ResearcherOutput) => ({
        taskId: finding.taskId,
        summary: finding.summary,
        confidence: finding.confidence,
        citations: finding.citations,
      })),
    });
    await hooks.onCritic?.(
      `Critic returned ${critique.findings.length} recommendations`,
    );

    const synthesis = await synthesizer.synthesize({
      query: input.query,
      findings: findings.map((finding: ResearcherOutput) => ({
        taskId: finding.taskId,
        summary: finding.summary,
        confidence: finding.confidence,
        citations: finding.citations,
      })),
      criticNotes: critique.findings,
    });

    await hooks.onCompleted?.("Research synthesis completed");

    return {
      plan,
      findings,
      critique,
      synthesis,
    };
  }
}
