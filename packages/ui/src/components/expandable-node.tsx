"use client";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/cn";

export type ExpandableNodeProps = {
  title: string;
  subtitle?: string;
  detail: string;
};

export function ExpandableNode({
  title,
  subtitle,
  detail,
}: ExpandableNodeProps) {
  const [open, setOpen] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setOpen((value) => !value)}
      className="w-full rounded-2xl border border-white/10 bg-white/4 p-4 text-left transition hover:bg-white/7"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-white">{title}</p>
          {subtitle ? (
            <p className="mt-1 text-sm text-white/50">{subtitle}</p>
          ) : null}
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-white/40 transition-transform",
            open && "rotate-180",
          )}
        />
      </div>
      {open ? (
        <p className="mt-4 text-sm leading-6 text-white/65">{detail}</p>
      ) : null}
    </button>
  );
}
