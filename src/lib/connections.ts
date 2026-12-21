import type { StoryEdge } from "@/lib/story-data";

export const connectionKinds = {
  road: { label: "Road", color: "#9CA0AA", dash: undefined },
  trade: { label: "Trade route", color: "#E2B86B", dash: "8 5" },
  alliance: { label: "Alliance", color: "#6EA68A", dash: undefined },
  conflict: { label: "Conflict", color: "#D46A5B", dash: "5 5" },
  river: { label: "River", color: "#6F8EB5", dash: undefined },
  border: { label: "Border", color: "#9CA0AA", dash: "3 5" },
  family: { label: "Family", color: "#E2B86B", dash: "8 5" },
  romance: { label: "Romance", color: "#D46A5B", dash: "4 4" },
  rivalry: { label: "Rivalry", color: "#D46A5B", dash: "6 6" },
} as const;

export type ConnectionKind = keyof typeof connectionKinds;
export const connectionKindKeys = Object.keys(connectionKinds) as ConnectionKind[];

export function connectionKindOf(edge: StoryEdge): ConnectionKind {
  const savedKind = edge.data?.kind;
  if (typeof savedKind === "string" && Object.hasOwn(connectionKinds, savedKind)) return savedKind as ConnectionKind;
  const label = typeof edge.label === "string" ? edge.label.toLowerCase() : "";
  if (/trade|spice|ore|supply|transit|shipping/.test(label)) return "trade";
  if (/conflict|war|blockade|enemy/.test(label)) return "conflict";
  if (/river|water/.test(label)) return "river";
  if (/border|boundary/.test(label)) return "border";
  if (/alliance|ties|pact|watch|controls/.test(label)) return "alliance";
  if (/family|blood|kin/.test(label)) return "family";
  if (/romance|love|lover|partner/.test(label)) return "romance";
  if (/rival|nemesis|competition/.test(label)) return "rivalry";
  return "road";
}

export function makeConnection(source: string, target: string, kind: ConnectionKind, label?: string): StoryEdge {
  return {
    id: `e-${crypto.randomUUID()}`,
    source,
    target,
    sourceHandle: "out",
    targetHandle: "in",
    type: "storyConnection",
    label: label?.trim() || connectionKinds[kind].label,
    data: { kind },
  };
}
