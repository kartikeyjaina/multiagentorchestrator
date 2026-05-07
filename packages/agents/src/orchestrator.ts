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

/**
 * Maximum number of researcher agents running in parallel.
 * Keeps OpenRouter request rate manageable.
 */
const MAX_PARALLEL_RESEARCHERS = 3;

/**
 * Run an array of async tasks with a concurrency cap.
 */
async function runWithConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  limit: number,
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < tasks.length) {
      const index = nextIndex++;
      const task = tasks[index];
      if (task) {
        results[index] = await task();
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, tasks.length) },
    () => worker(),
  );
  await Promise.all(workers);
  return results;
}

export class ResearchOrchestrator {
  constructor(private readonly provider: AIProvider) {}

  async execute(
    input: ResearchOrchestrationInput,
    hooks: ResearchOrchestrationHooks = {},
  ): Promise<ResearchOrchestrationResult> {
    // Each agent gets the shared provider — the provider handles its own
    // rate limiting internally. Agents are stateless so sharing is safe.
    const planner = new PlannerAgent(this.provider);
    const researcher = new ResearcherAgent(this.provider);
    const critic = new CriticAgent(this.provider);
    const synthesizer = new SynthesizerAgent(this.provider);

    // ── Phase 1: Planning ──────────────────────────────────────────────────
    await hooks.onPlanning?.("Planning research graph…", 5);
    const plan = await planner.plan(input);

    const researcherTasks = plan.graph.nodes.filter(
      (node) => node.agent === "researcher",
    );

    await hooks.onPlanning?.(
      `Planned ${plan.graph.nodes.length} nodes — ${researcherTasks.length} researcher tasks`,
      20,
    );

    // ── Phase 2: Parallel research (capped concurrency) ───────────────────
    const taskFns = researcherTasks.map(
      (task) => async (): Promise<ResearcherOutput> => {
        await hooks.onTaskProgress?.(task.id, `Starting: ${task.label}`, 25);

        const finding = await researcher.research({
          query: input.query,
          task,
          graph: plan.graph,
        });

        await hooks.onTaskProgress?.(task.id, `Completed: ${task.label}`, 75);
        return finding;
      },
    );

    const findings = await runWithConcurrency(taskFns, MAX_PARALLEL_RESEARCHERS);

    // ── Phase 3: Critic ────────────────────────────────────────────────────
    await hooks.onPlanning?.("Running critic analysis…", 80);
    const critique = await critic.critique({
      query: input.query,
      findings: findings.map((f) => ({
        taskId: f.taskId,
        summary: f.summary,
        confidence: f.confidence,
        citations: f.citations,
      })),
    });
    await hooks.onCritic?.(
      `Critic reviewed ${critique.findings.length} findings`,
    );

    // ── Phase 4: Synthesis ─────────────────────────────────────────────────
    const synthesis = await synthesizer.synthesize({
      query: input.query,
      findings: findings.map((f) => ({
        taskId: f.taskId,
        summary: f.summary,
        confidence: f.confidence,
        citations: f.citations,
      })),
      criticNotes: critique.findings,
    });

    await hooks.onCompleted?.("Research synthesis completed");

    return { plan, findings, critique, synthesis };
  }
}
