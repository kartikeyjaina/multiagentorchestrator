"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Activity,
  FileText,
  ShieldCheck,
  Sparkles,
  MessageCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  ActivityFeed,
  AnimatedButton,
  AnimatedCard,
  ExpandableNode,
  FloatingPanel,
  LoadingSkeleton,
  MarkdownRenderer,
  ResearchGraphView,
} from "@deep/ui";
import { api } from "../../lib/api";
import type {
  AgentOutput,
  ResearchGraph,
  ResearchRecord,
  ResearchTask,
  Source,
} from "@deep/shared";
import { useResearchSocket } from "../../hooks/use-research-socket";
import { ResearchChat } from "./research-chat";

type ResearchDetail = ResearchRecord & {
  tasks: ResearchTask[];
  outputs: AgentOutput[];
  sources: Source[];
  graph: ResearchGraph;
};

export function ResearchClient({ id }: { id: string }) {
  const router = useRouter();
  const [timeline, setTimeline] = useState<
    Array<{
      id: string;
      label: string;
      detail: string;
      status: "active" | "done" | "pending" | "warning";
    }>
  >([]);

  const research = useQuery<ResearchDetail>({
    queryKey: ["research", id],
    queryFn: () => api.get<ResearchDetail>(`/api/researches/${id}`),
  });

  useEffect(() => {
    if (!research.data) return;
    setTimeline([
      {
        id: "start",
        label: "Research started",
        detail: `Query: ${research.data.query}`,
        status: "done",
      },
      {
        id: "plan",
        label: "Planner graph generated",
        detail: "Tasks were decomposed and queued for parallel execution.",
        status: "done",
      },
      {
        id: "exec",
        label: "Agents running",
        detail: "Execution is being streamed live from the backend.",
        status: "active",
      },
    ]);
  }, [research.data]);

  useResearchSocket(id, {
    onPlanning: (payload) =>
      setTimeline((current) => [
        ...current.filter((item) => item.id !== payload.step),
        {
          id: payload.step,
          label: "Planning update",
          detail: payload.message,
          status: "active",
        },
      ]),
    onTaskProgress: (payload) =>
      setTimeline((current) => [
        ...current,
        {
          id: `${payload.taskId}-${payload.timestamp}`,
          label: "Task progress",
          detail: payload.message,
          status: "active",
        },
      ]),
    onCriticUpdate: (payload) =>
      setTimeline((current) => [
        ...current,
        {
          id: `${payload.taskId}-${payload.timestamp}-critic`,
          label: "Critic feedback",
          detail: payload.feedback,
          status: "warning",
        },
      ]),
    onCompleted: (payload) =>
      setTimeline((current) => [
        ...current,
        {
          id: `${payload.researchId}-complete`,
          label: "Research completed",
          detail: payload.synthesis.slice(0, 180),
          status: "done",
        },
      ]),
  });

  const activityItems = useMemo(
    () => [
      {
        id: "1",
        label: "Planner agent",
        detail: "Built the task graph and dependency chain.",
        status: "done" as const,
      },
      {
        id: "2",
        label: "Parallel researchers",
        detail: "Streaming outputs from concurrent agents.",
        status: "active" as const,
      },
      {
        id: "3",
        label: "Critic",
        detail: "Reviewing for missing evidence and weak claims.",
        status: "pending" as const,
      },
    ],
    [],
  );

  const graph = research.data?.graph;
  const synthesis =
    research.data?.synthesis ??
    "The research synthesis will appear here once the backend stream completes.";

  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center justify-between gap-4">
        <AnimatedButton onClick={() => router.push("/dashboard")}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </AnimatedButton>
        <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs uppercase tracking-[0.28em] text-emerald-200/80">
          <Activity className="h-3 w-3 animate-pulse" /> live execution
        </div>
      </div>

      <AnimatedCard className="p-6 md:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-4xl">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-300/70">
              Research session
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold text-white md:text-5xl">
              {research.data?.query ?? "Loading research session..."}
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-white/55">
              The center pane reveals the system thinking: planner graph, agent
              execution, critic feedback, and synthesis all update in real time.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
              <div className="text-white/35">Confidence</div>
              <div className="mt-2 text-xl font-semibold text-white">
                {Math.round(
                  (research.data?.graph?.nodes?.[0]?.confidence ?? 0.82) * 100,
                )}
                %
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
              <div className="text-white/35">Tasks</div>
              <div className="mt-2 text-xl font-semibold text-white">
                {research.data?.graph?.nodes?.length ?? 0}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
              <div className="text-white/35">Status</div>
              <div className="mt-2 text-xl font-semibold text-emerald-300">
                {research.data?.status ?? "running"}
              </div>
            </div>
          </div>
        </div>
      </AnimatedCard>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-6">
          {graph ? (
            <ResearchGraphView graph={graph} />
          ) : (
            <LoadingSkeleton className="h-105 rounded-[28px]" />
          )}

          <AnimatedCard className="p-6">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-white/35">
              <Sparkles className="h-3 w-3" /> synthesis
            </div>
            <div className="mt-4 rounded-3xl border border-white/10 bg-black/20 p-5">
              <MarkdownRenderer content={synthesis} />
            </div>
          </AnimatedCard>

          <AnimatedCard className="p-6">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-white/35">
              <FileText className="h-3 w-3" /> task execution
            </div>
            <div className="mt-4 space-y-3">
              {(research.data?.tasks ?? []).map((task) => (
                <ExpandableNode
                  key={task.id}
                  title={task.title}
                  subtitle={`${task.agent} • ${task.status}`}
                  detail={task.description}
                />
              ))}
              {!research.data ? (
                <LoadingSkeleton className="h-24 rounded-2xl" />
              ) : null}
            </div>
          </AnimatedCard>
        </div>

        <div className="space-y-6">
          <FloatingPanel title="activity stream">
            <ActivityFeed items={activityItems} />
          </FloatingPanel>

          <FloatingPanel title="timeline">
            <div className="space-y-3">
              {timeline.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-white/4 p-4"
                >
                  <div className="text-sm font-medium text-white">
                    {item.label}
                  </div>
                  <div className="mt-1 text-sm text-white/55">
                    {item.detail}
                  </div>
                </div>
              ))}
            </div>
          </FloatingPanel>

          <FloatingPanel title="sources and trust">
            <div className="space-y-3 text-sm text-white/60">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-300" /> Citations
                validated before synthesis
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/3 p-4">
                Source preview cards and confidence metrics can be expanded here
                for every referenced claim.
              </div>
            </div>
          </FloatingPanel>
        </div>
      </div>

      {/* Chat Section */}
      <AnimatedCard className="p-6">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-white/35 mb-4">
          <MessageCircle className="h-3 w-3" /> Research Assistant Chat
        </div>
        <ResearchChat researchId={id} />
      </AnimatedCard>
    </div>
  );
}
