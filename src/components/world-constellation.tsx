"use client";

import { entityMeta, type StoryEdge, type StoryNode } from "@/lib/story-data";

type Props = {
  nodes?: StoryNode[];
  edges?: StoryEdge[];
  showLabels?: boolean;
  className?: string;
};

export default function WorldConstellation({ nodes = [], edges = [], showLabels = false, className = "" }: Props) {
  if (!nodes.length) {
    return (
      <svg viewBox="0 0 320 180" className={`constellation-svg empty ${className}`} aria-hidden="true">
        <circle cx="160" cy="90" r="34" fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />
        <circle cx="160" cy="90" r="58" fill="none" stroke="rgba(255,255,255,0.07)" />
        <circle cx="160" cy="90" r="4" fill="rgba(245,158,11,0.55)" />
      </svg>
    );
  }

  const xs = nodes.map((n) => n.position?.x ?? 0);
  const ys = nodes.map((n) => n.position?.y ?? 0);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const spanX = Math.max(120, maxX - minX);
  const spanY = Math.max(80, maxY - minY);
  const padX = 42;
  const padY = 30;
  const width = 320;
  const height = 180;

  const project = (x: number, y: number) => ({
    px: padX + ((x - minX) / spanX) * (width - padX * 2),
    py: padY + ((y - minY) / spanY) * (height - padY * 2),
  });

  const posMap = new Map<string, { px: number; py: number; color: string; label: string }>();
  nodes.forEach((node) => {
    const { px, py } = project(node.position?.x ?? 0, node.position?.y ?? 0);
    const color = entityMeta[node.data?.type]?.color || "#f59e0b";
    posMap.set(node.id, { px, py, color, label: node.data?.label || "" });
  });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={`constellation-svg ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id="constellationGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.14)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>

      <circle cx="160" cy="90" r="85" fill="url(#constellationGlow)" />

      {edges.map((edge, idx) => {
        const from = posMap.get(edge.source);
        const to = posMap.get(edge.target);
        if (!from || !to) return null;
        const midX = (from.px + to.px) / 2;
        const midY = (from.py + to.py) / 2 - 10;
        return (
          <path
            key={edge.id || idx}
            d={`M ${from.px} ${from.py} Q ${midX} ${midY} ${to.px} ${to.py}`}
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1.4"
            strokeDasharray={edge.animated ? "4 4" : undefined}
            className="constellation-edge"
          />
        );
      })}

      {Array.from(posMap.entries()).map(([id, pt], idx) => (
        <g key={id} className="constellation-node">
          {idx === 0 && <circle cx={pt.px} cy={pt.py} r="11" fill={pt.color} opacity="0.2" className="constellation-pulse" />}
          <circle cx={pt.px} cy={pt.py} r="5.5" fill="#090b10" stroke={pt.color} strokeWidth="2" />
          <circle cx={pt.px} cy={pt.py} r="2.2" fill={pt.color} />
          {showLabels && pt.label && (
            <text x={pt.px} y={pt.py - 10} textAnchor="middle" className="constellation-label">
              {pt.label.length > 16 ? `${pt.label.slice(0, 15)}…` : pt.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
