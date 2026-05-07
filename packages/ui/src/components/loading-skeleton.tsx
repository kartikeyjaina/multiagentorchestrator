import { cn } from "../lib/cn";

export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded-2xl bg-white/5", className)} />
  );
}
