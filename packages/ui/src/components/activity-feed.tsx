import { motion } from "framer-motion";
import { CheckCircle2, Loader2, Sparkles, TriangleAlert } from "lucide-react";
import { cn } from "../lib/cn";

export type ActivityItem = {
  id: string;
  label: string;
  detail: string;
  status: "active" | "done" | "pending" | "warning";
};

const iconMap = {
  active: Loader2,
  done: CheckCircle2,
  pending: Sparkles,
  warning: TriangleAlert,
} as const;

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const Icon = iconMap[item.status];
        return (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.06 }}
            className={cn(
              "flex items-start gap-3 rounded-2xl border border-white/10 bg-black/20 p-4 backdrop-blur-xl",
              item.status === "warning" && "border-amber-500/30 bg-amber-500/5",
            )}
          >
            <div
              className={cn(
                "mt-0.5 rounded-full p-2",
                item.status === "active"
                  ? "bg-cyan-500/15 text-cyan-300"
                  : "bg-white/5 text-white/70",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4",
                  item.status === "active" && "animate-spin",
                )}
              />
            </div>
            <div>
              <p className="text-sm font-medium text-white">{item.label}</p>
              <p className="mt-1 text-sm text-white/60">{item.detail}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
