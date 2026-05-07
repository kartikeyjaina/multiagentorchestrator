"use client";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "../lib/cn";

export function FloatingPanel({
  className,
  title,
  children,
}: {
  className?: string;
  title?: string;
  children: ReactNode;
}) {
  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className={cn(
        "rounded-3xl border border-white/10 bg-black/30 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl",
        className,
      )}
    >
      {title ? (
        <div className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-white/40">
          {title}
        </div>
      ) : null}
      {children}
    </motion.aside>
  );
}
