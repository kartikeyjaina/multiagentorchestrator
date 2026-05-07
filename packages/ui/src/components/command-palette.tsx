"use client";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Command, Search } from "lucide-react";
import { cn } from "../lib/cn";

export type CommandItem = {
  id: string;
  title: string;
  subtitle?: string;
  onSelect: () => void;
};

export function CommandPalette({
  items,
  open,
  onOpenChange,
}: {
  items: CommandItem[];
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () =>
      items.filter((item) =>
        `${item.title} ${item.subtitle ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [items, query],
  );

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 20 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-24 backdrop-blur-xl"
          onClick={() => onOpenChange(false)}
        >
          <motion.div
            className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#09111f] shadow-[0_30px_100px_rgba(0,0,0,0.6)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
              <Search className="h-4 w-4 text-white/40" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search actions, researches, settings..."
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
              />
              <Command className="h-4 w-4 text-white/25" />
            </div>
            <div className="max-h-105 overflow-y-auto p-2">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  onClick={item.onSelect}
                  className={cn(
                    "flex w-full items-start justify-between rounded-2xl px-4 py-3 text-left transition hover:bg-white/5",
                  )}
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {item.title}
                    </p>
                    {item.subtitle ? (
                      <p className="mt-1 text-sm text-white/50">
                        {item.subtitle}
                      </p>
                    ) : null}
                  </div>
                  <span className="text-xs uppercase tracking-[0.2em] text-white/30">
                    enter
                  </span>
                </button>
              ))}
              {filtered.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-white/45">
                  No results
                </div>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
