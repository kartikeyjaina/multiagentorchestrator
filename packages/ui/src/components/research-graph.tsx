import { motion } from "framer-motion";
import { cn } from "../lib/cn";
import type { ResearchGraph } from "@deep/shared";

export function ResearchGraphView({ graph }: { graph: ResearchGraph }) {
  const width = 920;
  const height = 340;
  const nodes = graph.nodes.map((node, index) => ({
    ...node,
    x: 120 + (index % 3) * 280 + (index % 2) * 45,
    y: 80 + Math.floor(index / 3) * 120,
  }));

  return (
    <div className="overflow-hidden rounded-[28px] border border-white/10 bg-[#060b14] p-4 shadow-[0_30px_100px_rgba(0,0,0,0.5)]">
      <div className="mb-4 flex items-center justify-between px-2">
        <div>
          <p className="text-sm font-medium text-white">
            Research Dependency Graph
          </p>
          <p className="mt-1 text-sm text-white/45">
            Planner decomposition, execution order, and live status.
          </p>
        </div>
        <div className="text-xs uppercase tracking-[0.3em] text-white/30">
          live
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-85 w-full">
        <defs>
          <linearGradient id="edge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(34,211,238,0.2)" />
            <stop offset="100%" stopColor="rgba(59,130,246,0.8)" />
          </linearGradient>
        </defs>
        {graph.edges.map((edge, index) => {
          const from = nodes.find((node) => node.id === edge.from);
          const to = nodes.find((node) => node.id === edge.to);
          if (!from || !to) return null;
          return (
            <motion.line
              key={`${edge.from}-${edge.to}-${index}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke="url(#edge)"
              strokeWidth="2"
              strokeDasharray="6 8"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8 }}
            />
          );
        })}
        {nodes.map((node, index) => (
          <motion.g
            key={node.id}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.08 }}
          >
            <circle
              cx={node.x}
              cy={node.y}
              r={32}
              fill={
                node.status === "complete"
                  ? "rgba(34,197,94,0.2)"
                  : "rgba(255,255,255,0.06)"
              }
              stroke={
                node.status === "complete"
                  ? "rgba(34,197,94,0.55)"
                  : "rgba(255,255,255,0.16)"
              }
              strokeWidth="1.5"
            />
            <circle
              cx={node.x}
              cy={node.y}
              r={7}
              fill={
                node.status === "running"
                  ? "#22d3ee"
                  : node.status === "complete"
                    ? "#22c55e"
                    : "#64748b"
              }
            />
            <text
              x={node.x}
              y={node.y + 54}
              fill="rgba(255,255,255,0.8)"
              fontSize="12"
              textAnchor="middle"
            >
              {node.label}
            </text>
            <text
              x={node.x}
              y={node.y + 70}
              fill="rgba(255,255,255,0.45)"
              fontSize="10"
              textAnchor="middle"
            >
              {node.agent}
            </text>
          </motion.g>
        ))}
      </svg>
    </div>
  );
}
