import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { AnimatedButton, AnimatedCard } from "@deep/ui";

export default function HomePage() {
  return (
    <main className="min-h-screen px-4 py-10 md:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-7xl items-center">
        <AnimatedCard className="grid w-full gap-8 p-8 lg:grid-cols-[1.2fr_0.8fr] lg:p-12">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.28em] text-cyan-200/80">
              <Sparkles className="h-3 w-3" /> next-generation AI research OS
            </div>
            <h1 className="font-display text-5xl font-semibold leading-tight text-white md:text-7xl">
              Deep Research for teams that need more than chat.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/60 md:text-lg">
              Plan, parallelize, critique, and synthesize complex research goals
              with a cinematic live execution surface inspired by the best
              modern AI products.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/chat">
                <AnimatedButton className="h-12 bg-cyan-500 text-white hover:bg-cyan-600">
                  Start Chat <ArrowRight className="h-4 w-4" />
                </AnimatedButton>
              </Link>
              <Link href="/dashboard">
                <AnimatedButton className="h-12 bg-white text-[#08101f] hover:bg-cyan-300">
                  Enter dashboard <ArrowRight className="h-4 w-4" />
                </AnimatedButton>
              </Link>
              <Link href="/register">
                <AnimatedButton className="h-12">Create account</AnimatedButton>
              </Link>
            </div>
          </div>
          <div className="grid gap-4 rounded-[28px] border border-white/10 bg-black/30 p-5 backdrop-blur-xl">
            {[
              "Planner decomposes query into a dependency-aware graph.",
              "Research agents execute in parallel and stream progress live.",
              "Critic validates claims before the final synthesis is shown.",
            ].map((item) => (
              <div
                key={item}
                className="rounded-2xl border border-white/10 bg-white/3 p-4 text-sm text-white/65"
              >
                {item}
              </div>
            ))}
          </div>
        </AnimatedCard>
      </div>
    </main>
  );
}
