"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AnimatedButton, AnimatedCard, LoadingSkeleton } from "@deep/ui";
import { api } from "../../lib/api";

type AuthMode = "login" | "register";

export function AuthPanel({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const result =
        mode === "login"
          ? await api.post<{
              user: { id: string };
              tokens: { accessToken: string };
            }>("/api/auth/login", payload)
          : await api.post<{
              user: { id: string };
              tokens: { accessToken: string };
            }>("/api/auth/register", payload);
      window.localStorage.setItem("accessToken", result.tokens.accessToken);
      // Persist basic user info so client UI can render immediately
      try {
        window.localStorage.setItem("user", JSON.stringify(result.user));
      } catch {
        // ignore
      }
      router.push("/dashboard");
      router.refresh();
    } catch (authError) {
      setError(
        authError instanceof Error
          ? authError.message
          : "Unable to authenticate",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatedCard className="mx-auto w-full max-w-xl p-8 md:p-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-cyan-300/70">
            Deep Research Platform
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-white md:text-4xl">
            {mode === "login" ? "Welcome back." : "Create your research OS."}
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-white/55">
            {mode === "login"
              ? "Resume live research sessions, inspect agent behavior, and ship sharper decisions."
              : "Launch a multi-agent research environment with streaming intelligence and production-grade controls."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" ? (
          <input
            name="name"
            placeholder="Your name"
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-white/35"
          />
        ) : null}
        <input
          name="email"
          type="email"
          placeholder="Work email"
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-white/35"
        />
        <input
          name="password"
          type="password"
          placeholder="Password"
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-white/35"
        />

        {error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        ) : null}

        <AnimatedButton
          type="submit"
          className="h-12 w-full bg-white text-[#08101f] hover:bg-cyan-300"
          disabled={loading}
        >
          {loading ? (
            <LoadingSkeleton className="h-4 w-24" />
          ) : mode === "login" ? (
            "Continue"
          ) : (
            "Start Researching"
          )}
        </AnimatedButton>
      </form>
    </AnimatedCard>
  );
}
