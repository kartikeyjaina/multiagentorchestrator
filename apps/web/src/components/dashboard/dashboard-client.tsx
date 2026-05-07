"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  ActivityFeed,
  AnimatedButton,
  AnimatedCard,
  FloatingPanel,
  LoadingSkeleton,
  StreamingText,
} from "@deep/ui";
import { api } from "../../lib/api";
import { useUiStore } from "../../store/ui-store";

export function DashboardClient() {
  const router = useRouter();
  const { setCommandPaletteOpen } = useUiStore();
  const [query, setQuery] = useState(
    "Research the AI browser market and identify startup opportunities",
  );

  const researches = useQuery({
    queryKey: ["researches"],
    queryFn: () =>
      api.get<
        Array<{
          id: string;
          query: string;
          status: string;
          updatedAt: string;
          createdAt: string;
        }>
      >("/api/researches"),
  });

  const createResearch = useMutation({
    mutationFn: (value: string) =>
      api.post<{ research: { id: string } }>("/api/researches?skipAgents=true", {
        query: value,
      }),
    onSuccess: (result) => router.push(`/research/${result.research.id}`),
    onError: (err) => {
      // surface error in console for now; UI will also show disabled state
      // you can expand this to show an inline error notification
      console.error("createResearch failed", err);
    },
  });

  const activityItems = useMemo(
    () => [
      {
        id: "a1",
        label: "Planner agent",
        detail: "Decomposed the query into parallelizable tasks.",
        status: "done" as const,
      },
      {
        id: "a2",
        label: "Research agents",
        detail: "Executing live evidence gathering across the web.",
        status: "active" as const,
      },
      {
        id: "a3",
        label: "Critic agent",
        detail: "Waiting to validate the first wave of findings.",
        status: "pending" as const,
      },
    ],
    [],
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
      <div className="space-y-6">
        <AnimatedCard className="relative overflow-hidden p-7 md:p-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,0.14),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.14),transparent_25%)]" />
          <div className="relative space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.28em] text-cyan-200/80">
              <Sparkles className="h-3 w-3" />
              multi-agent research system
            </div>
            <div>
              <h1 className="font-display text-4xl font-semibold leading-tight text-white md:text-6xl">
                Research at the speed of parallel intelligence.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-white/60 md:text-lg">
                Submit a deep research goal, watch the planner break it down,
                see specialist agents work in parallel, and inspect the critic
                and synthesis layers as they stream live.
              </p>
            </div>

            <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
              <textarea
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="min-h-28 rounded-3xl border border-white/10 bg-black/30 p-5 text-sm leading-6 text-white outline-none placeholder:text-white/30"
                placeholder="Enter a research objective..."
              />
              <div className="flex flex-col gap-3">
                <AnimatedButton
                  className="h-14 min-w-44 bg-white text-[#09111f] hover:bg-cyan-300"
                  onClick={() => {
                    const token = typeof window !== "undefined" ? window.localStorage.getItem("accessToken") : null;
                    if (!token) {
                      router.push("/login");
                      return;
                    }
                    createResearch.mutate(query);
                  }}
                  disabled={createResearch.isPending}
                >
                  Start research
                  <ArrowRight className="h-4 w-4" />
                </AnimatedButton>
                <AnimatedButton
                  className="h-14"
                  onClick={() => setCommandPaletteOpen(true)}
                >
                  Open command palette
                </AnimatedButton>
              </div>
            </div>
          </div>
        </AnimatedCard>

        <div className="grid gap-6 md:grid-cols-2">
          <AnimatedCard className="p-6">
            <h2 className="font-display text-2xl text-white">
              Recent research
            </h2>
            <div className="mt-5 space-y-3">
              {researches.isLoading
                ? Array.from({ length: 4 }).map((_, index) => (
                    <LoadingSkeleton key={index} className="h-16 rounded-2xl" />
                  ))
                : researches.data?.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => router.push(`/research/${item.id}`)}
                      className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/3 p-4 text-left transition hover:bg-white/6"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">
                          {item.query}
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.22em] text-white/35">
                          {item.status}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-white/35" />
                    </button>
                  ))}
            </div>
          </AnimatedCard>

          <AnimatedCard className="p-6">
            <h2 className="font-display text-2xl text-white">
              Live operator notes
            </h2>
            <p className="mt-3 text-sm leading-6 text-white/55">
              <StreamingText text="The system is designed to feel like a research operating system, not a CRUD dashboard. Every screen should make the process visible." />
            </p>
          </AnimatedCard>
        </div>
      </div>

      <div className="space-y-6">
        <FloatingPanel title="execution stream">
          <ActivityFeed items={activityItems} />
        </FloatingPanel>

        <FloatingPanel title="system posture">
          <div className="space-y-4 text-sm text-white/60">
            <div className="flex items-center justify-between">
              <span>Auth</span>
              <span className="text-emerald-300">Protected</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Streaming</span>
              <span className="text-cyan-300">Socket.IO</span>
            </div>
            <div className="flex items-center justify-between">
              <span>AI layer</span>
              <span className="text-blue-300">Gemini</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Architecture</span>
              <span className="text-white">Monolithic modular</span>
            </div>
          </div>
        </FloatingPanel>
      </div>
    </div>
  );
}
