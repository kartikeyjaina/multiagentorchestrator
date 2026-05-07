"use client";

import { useMemo, useEffect, useState } from "react";
import {
  Bot,
  BriefcaseBusiness,
  Command,
  LayoutDashboard,
  Settings,
  SquarePen,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { AnimatedButton, CommandPalette } from "@deep/ui";
import { api } from "../../lib/api";
import { useUiStore } from "../../store/ui-store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { commandPaletteOpen, setCommandPaletteOpen, toggleSidebar } =
    useUiStore();

  // Initialize without reading `localStorage` during render to avoid
  // SSR/client HTML mismatch. Populate from storage in an effect.
  const [user, setUser] = useState<{ id: string; name?: string } | null>(null);

  useEffect(() => {
    let mounted = true;

    try {
      const raw = window.localStorage.getItem("user");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (mounted) setUser(parsed);
      }
    } catch {}

    // Refresh server-side user snapshot if we have a token but no user cached
    const token = window.localStorage.getItem("accessToken");
    if (!token) return () => {
      mounted = false;
    };

    if (user) return () => {
      mounted = false;
    };

    api
      .get<{ id: string; name?: string }>("/api/auth/me")
      .then((u) => {
        if (mounted) {
          setUser(u);
          try {
            window.localStorage.setItem("user", JSON.stringify(u));
          } catch {}
        }
      })
      .catch(() => {
        if (mounted) setUser(null);
      });

    return () => {
      mounted = false;
    };
  }, [user]);

  const commands = useMemo(
    () => [
      {
        id: "dashboard",
        title: "Go to dashboard",
        subtitle: "Open the research home base",
        onSelect: () => router.push("/dashboard"),
      },
      {
        id: "new",
        title: "Start research",
        subtitle: "Create a new deep research query",
        onSelect: () => router.push("/dashboard"),
      },
      {
        id: "settings",
        title: "Open settings",
        subtitle: "Adjust account and security controls",
        onSelect: () => router.push("/settings"),
      },
    ],
    [router],
  );

  return (
    <div className="min-h-screen text-white">
      <CommandPalette
        items={commands}
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />
      <div className="flex min-h-screen">
        <aside className="hidden w-80 border-r border-white/10 bg-black/15 p-6 backdrop-blur-xl lg:flex lg:flex-col">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-300 shadow-lg shadow-cyan-500/10">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Deep Research</p>
              <p className="text-xs uppercase tracking-[0.24em] text-white/35">
                AI operating system
              </p>
            </div>
          </div>

          <nav className="space-y-2">
            {[
              { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
              { href: "/settings", label: "Settings", icon: Settings },
              { href: "/login", label: "Login", icon: SquarePen },
              { href: "/register", label: "Register", icon: BriefcaseBusiness },
            ]
              .filter((item) => {
                // hide login/register when we have a local user snapshot
                if (user && (item.href === "/login" || item.href === "/register")) return false;
                return true;
              })
              .map((item) => (
                <button
                  key={item.href}
                  onClick={() => router.push(item.href)}
                  className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm text-white/70 transition hover:bg-white/5 hover:text-white"
                >
                  <item.icon className="h-4 w-4 text-white/35" />
                  {item.label}
                </button>
              ))}
          </nav>

          <div className="mt-auto pt-6">
            <div className="rounded-3xl border border-white/10 bg-linear-to-br from-cyan-500/10 to-blue-500/5 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/70">
                Live intelligence
              </p>
              <p className="mt-3 text-sm leading-6 text-white/60">
                Planner, researchers, critic, and synthesizer all stream into a
                single execution surface.
              </p>
            </div>
          </div>
        </aside>

        <main className="relative flex-1 overflow-hidden">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-black/20 px-4 py-3 backdrop-blur-xl md:px-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-white/35">
                  Research platform
                </p>
                <p className="mt-1 font-display text-lg text-white">
                  Streaming multi-agent intelligence
                </p>
              </div>
              <div className="flex items-center gap-2">
                <AnimatedButton onClick={() => setCommandPaletteOpen(true)}>
                  Command K
                </AnimatedButton>
                <AnimatedButton onClick={toggleSidebar} className="lg:hidden">
                  Menu
                </AnimatedButton>
                {user ? (
                  <div className="ml-3 text-sm text-white/80">{user.name ?? user.id}</div>
                ) : (
                  <AnimatedButton onClick={() => router.push('/login')} className="ml-3 h-9 px-3">
                    Login
                  </AnimatedButton>
                )}
              </div>
            </div>
          </header>
          <div className="shell-grid relative min-h-[calc(100vh-72px)] bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.08),transparent_30%)] p-4 md:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
