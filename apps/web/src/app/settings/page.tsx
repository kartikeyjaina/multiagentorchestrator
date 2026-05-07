import { AppShell } from "../../components/shell/app-shell";
import { AnimatedCard, FloatingPanel, AnimatedButton } from "@deep/ui";

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <AnimatedCard className="p-8">
          <p className="text-xs uppercase tracking-[0.3em] text-cyan-300/70">
            Account settings
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-white">
            Security, roles, and model controls.
          </h1>
          <div className="mt-8 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
              JWT access rotation, refresh session management, and role-based
              access control live here.
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/4 p-4">
              CSRF, rate limiting, and login protection should be surfaced
              clearly for operators.
            </div>
            <AnimatedButton className="mt-2">Save settings</AnimatedButton>
          </div>
        </AnimatedCard>
        <FloatingPanel title="model controls">
          <div className="space-y-3 text-sm text-white/60">
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/4 p-4">
              <span>Gemini model</span>
              <span className="text-white">gemini-2.0-flash</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/4 p-4">
              <span>Stream rendering</span>
              <span className="text-cyan-300">Enabled</span>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/4 p-4">
              <span>Role support</span>
              <span className="text-emerald-300">Active</span>
            </div>
          </div>
        </FloatingPanel>
      </div>
    </AppShell>
  );
}
