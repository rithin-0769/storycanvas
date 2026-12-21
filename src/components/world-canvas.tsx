"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  addEdge, Background, BackgroundVariant, Controls, Handle, MarkerType, MiniMap,
  Position, ReactFlow, useEdgesState, useNodesInitialized, useNodesState, useReactFlow,
  useStore, type Connection, type NodeProps, type ReactFlowInstance,
} from "@xyflow/react";
import {
  Activity, ArrowLeft, ArrowRight, BookOpen, Building2, Castle, Check, CloudSun,
  Columns3, Command, Download, FileText, Flag, Image as ImageIcon, Landmark,
  LayoutGrid, LayoutTemplate, Link2, Map, MapPin, Mountain, Network, Pencil, Plus,
  ScanLine, Search, ShipWheel, Shuffle, Sparkles, Tag, Trash2, User, Users,
  WandSparkles, X,
} from "lucide-react";
import {
  entityMeta, instantiateTemplate, quickFillCanvas, worldTemplates,
  type ActId, type EntityType, type StoryEdge, type StoryNode, type StoryNodeData, type WorldTemplate,
} from "@/lib/story-data";
import { connectionKindOf, connectionKinds, makeConnection, type ConnectionKind } from "@/lib/connections";
import ConnectionsPanel from "@/components/connections-panel";
import StoryConnection from "@/components/story-connection";

type World = {
  id: number;
  title: string;
  genre: string;
  description: string;
  canvas: { nodes: StoryNode[]; edges: StoryEdge[] } | null;
};

type ViewMode = "board" | "canvas" | "pacing";

type TransientNodeData = StoryNodeData & {
  _connectionCount?: number;
  _dimmed?: boolean;
  _matched?: boolean;
  _onQuickEdit?: (id: string, patch: Partial<StoryNodeData>) => void;
};

const ACTS: Array<{ id: ActId; title: string; accent: string }> = [
  { id: "inbox", title: "Idea Inbox", accent: "#9CA0AA" },
  { id: "act1", title: "Act I: Setup", accent: "#E2B86B" },
  { id: "act2", title: "Act II: Confrontation", accent: "#D46A5B" },
  { id: "act3", title: "Act III: Resolution", accent: "#6EA68A" },
];

const icons: Record<EntityType, React.ElementType> = {
  character: User,
  city: Building2,
  region: Mountain,
  landmark: Landmark,
  faction: Flag,
  ruin: Castle,
  port: ShipWheel,
};

function StoryNodeCard({ id, data, selected, isConnectable }: NodeProps<StoryNode>) {
  const nodeData = data as TransientNodeData;
  const Icon = icons[nodeData.type] || MapPin;
  const meta = entityMeta[nodeData.type] || entityMeta.city;
  const [editing, setEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState(nodeData.label);
  const [draftSubtitle, setDraftSubtitle] = useState(nodeData.subtitle);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setDraftLabel(nodeData.label);
    setDraftSubtitle(nodeData.subtitle);
  }, [nodeData.label, nodeData.subtitle]);

  useEffect(() => {
    setImgError(false);
  }, [nodeData.avatar]);

  function commitEdit() {
    setEditing(false);
    const nextLabel = draftLabel.trim() || nodeData.label;
    const nextSub = draftSubtitle.trim() || nodeData.subtitle;
    if (nextLabel !== nodeData.label || nextSub !== nodeData.subtitle) {
      nodeData._onQuickEdit?.(id, { label: nextLabel, subtitle: nextSub });
    }
  }

  function cancelEdit() {
    setDraftLabel(nodeData.label);
    setDraftSubtitle(nodeData.subtitle);
    setEditing(false);
  }

  const tags = Array.isArray(nodeData.tags) ? nodeData.tags : [];
  const connCount = nodeData._connectionCount ?? 0;
  const showAvatar = Boolean(nodeData.avatar && !imgError);

  return (
    <div
      className={`story-node ${selected ? "selected" : ""} ${nodeData._dimmed ? "dimmed" : ""} ${nodeData._matched ? "matched" : ""}`}
      style={{ "--node-color": meta.color } as React.CSSProperties}
    >
      <Handle id="in" type="target" position={Position.Left} isConnectable={isConnectable} title="Incoming connection" />
      <div className="node-type-bar">
        <span className="node-type-label">
          <span className="node-type-dot" />
          {nodeData.sceneCode ? `${nodeData.sceneCode} · ` : ""}
          {meta.label}
          {nodeData.status ? ` · ${nodeData.status}` : ""}
        </span>
        <button
          type="button"
          className="node-edit-btn nodrag nopan"
          aria-label={editing ? "Save quick edit" : "Quick edit node"}
          title={editing ? "Save" : "Quick edit"}
          onClick={(e) => {
            e.stopPropagation();
            if (editing) commitEdit();
            else setEditing(true);
          }}
        >
          {editing ? <Check size={12} /> : <Pencil size={11} />}
        </button>
      </div>

      <div className="node-main">
        <div className="node-icon">
          {showAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={nodeData.avatar} alt={nodeData.label} className="node-avatar-img" onError={() => setImgError(true)} />
          ) : (
            <Icon size={17} />
          )}
        </div>

        {editing ? (
          <div className="node-inline-form nodrag nopan" onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus
              className="node-inline-input"
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitEdit();
                if (e.key === "Escape") cancelEdit();
              }}
              placeholder="Name"
            />
            <input
              className="node-inline-sub"
              value={draftSubtitle}
              onChange={(e) => setDraftSubtitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitEdit();
                if (e.key === "Escape") cancelEdit();
              }}
              placeholder="Kind / role"
            />
          </div>
        ) : (
          <div
            className="node-copy"
            onDoubleClick={(e) => {
              e.stopPropagation();
              setEditing(true);
            }}
            title="Double-click to quick-edit"
          >
            <strong>{nodeData.label}</strong>
            <span>{nodeData.subtitle}</span>
          </div>
        )}
      </div>

      {(tags.length > 0 || connCount > 0) && (
        <div className="node-meta-row">
          {tags.slice(0, 2).map((tag) => (
            <span key={tag} className="node-tag">{tag}</span>
          ))}
          {tags.length > 2 && <span className="node-tag">+{tags.length - 2}</span>}
          {connCount > 0 && (
            <span className="node-conn-count" title={`${connCount} ${connCount === 1 ? "connection" : "connections"}`}>
              <Link2 size={10} /> {connCount}
            </span>
          )}
        </div>
      )}

      <Handle id="out" type="source" position={Position.Right} isConnectable={isConnectable} title="Outgoing connection" />
    </div>
  );
}

const nodeTypes = { story: StoryNodeCard };
const edgeTypes = { storyConnection: StoryConnection };
const palette: Array<{ type: EntityType; label: string }> = [
  { type: "city", label: "City" },
  { type: "region", label: "Region" },
  { type: "landmark", label: "Landmark" },
  { type: "faction", label: "Faction" },
  { type: "ruin", label: "Ruin" },
  { type: "character", label: "Character" },
  { type: "port", label: "Port" },
];

function FitCanvas({ request }: { request: number }) {
  const initialized = useNodesInitialized();
  const width = useStore((state) => state.width);
  const height = useStore((state) => state.height);
  const { fitView } = useReactFlow();
  useEffect(() => {
    if (!initialized || !width || !height) return;
    const frame = requestAnimationFrame(() => {
      void fitView({ padding: 0.22, duration: 300, minZoom: 0.12, maxZoom: 1.2 });
    });
    return () => cancelAnimationFrame(frame);
  }, [initialized, width, height, request, fitView]);
  return null;
}

function MarkdownLore({ text }: { text: string }) {
  return (
    <div className="lore-output">
      {text.split("\n").map((line, i) => {
        if (line.startsWith("### ")) return <h3 key={i}>{line.slice(4)}</h3>;
        if (line.startsWith("#### ")) return <h4 key={i}>{line.slice(5)}</h4>;
        if (!line) return <br key={i} />;
        const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/g);
        return (
          <p key={i}>
            {parts.map((part, j) =>
              part.startsWith("**") ? <strong key={j}>{part.slice(2, -2)}</strong> : part.startsWith("*") ? <em key={j}>{part.slice(1, -1)}</em> : part,
            )}
          </p>
        );
      })}
    </div>
  );
}

export default function WorldCanvas({ world }: { world: World }) {
  const initial = world.canvas?.nodes?.length ? world.canvas : { nodes: [], edges: [] };
  const [bookTitle, setBookTitle] = useState(world.title);
  const [viewMode, setViewMode] = useState<ViewMode>("canvas");
  const [nodes, setNodes, onNodesChange] = useNodesState<StoryNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<StoryEdge>(initial.edges);
  const [selectedId, setSelectedId] = useState<string | null>(initial.nodes[0]?.id ?? null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [inspectorMode, setInspectorMode] = useState<"place" | "connections">("place");
  const [showTemplates, setShowTemplates] = useState(false);
  const [showCommand, setShowCommand] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [flow, setFlow] = useState<ReactFlowInstance<StoryNode, StoryEdge> | null>(null);
  const [fitRequest, setFitRequest] = useState(0);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "unsaved">("saved");
  const [lore, setLore] = useState("");
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [canvasSearch, setCanvasSearch] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const [dragOverAct, setDragOverAct] = useState<ActId | null>(null);
  const initialized = useRef(false);

  const selected = nodes.find((node) => node.id === selectedId) ?? null;
  const relatedEdges = edges.filter((edge) => edge.source === selectedId || edge.target === selectedId);

  // Keyboard shortcuts: Cmd/Ctrl + K for command palette, Esc to close drawers
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowCommand((prev) => !prev);
        setCmdQuery("");
      } else if (e.key === "Escape") {
        if (showCommand) setShowCommand(false);
        else if (rightOpen) setRightOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCommand, rightOpen]);

  const selectConnection = useCallback((id: string) => {
    setSelectedEdgeId(id);
    setInspectorMode("connections");
    setRightOpen(true);
  }, []);

  const handleQuickEdit = useCallback(
    (id: string, patch: Partial<StoryNodeData>) => {
      setNodes((current) =>
        current.map((node) => (node.id === id ? { ...node, data: { ...node.data, ...patch } } : node)),
      );
    },
    [setNodes],
  );

  const visibleNodes = useMemo<StoryNode[]>(() => {
    const q = canvasSearch.trim().toLowerCase();
    return nodes.map((node) => {
      const connectionCount = edges.filter((e) => e.source === node.id || e.target === node.id).length;
      const haystack = `${node.data.label} ${node.data.subtitle} ${node.data.type} ${node.data.status || ""} ${(node.data.tags || []).join(" ")}`.toLowerCase();
      const matched = q.length > 0 && haystack.includes(q);
      const dimmed = q.length > 0 && !matched;
      return {
        ...node,
        data: {
          ...node.data,
          _connectionCount: connectionCount,
          _matched: matched,
          _dimmed: dimmed,
          _onQuickEdit: handleQuickEdit,
        },
      };
    });
  }, [nodes, edges, canvasSearch, handleQuickEdit]);

  const visibleEdges = useMemo<StoryEdge[]>(
    () =>
      edges.map((edge) => {
        const kind = connectionKindOf(edge);
        const color = connectionKinds[kind].color;
        return {
          ...edge,
          type: "storyConnection",
          sourceHandle: "out",
          targetHandle: "in",
          hidden: false,
          selected: edge.id === selectedEdgeId,
          data: { ...edge.data, kind, onSelect: selectConnection },
          markerEnd: { type: MarkerType.ArrowClosed, color, width: 18, height: 18, markerUnits: "userSpaceOnUse" },
          ariaLabel: `${typeof edge.label === "string" ? edge.label : connectionKinds[kind].label}: ${nodes.find((node) => node.id === edge.source)?.data.label || "place"} to ${nodes.find((node) => node.id === edge.target)?.data.label || "place"}`,
        };
      }),
    [edges, nodes, selectedEdgeId, selectConnection],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) return;
      setEdges((current) => addEdge(makeConnection(connection.source!, connection.target!, "road"), current));
    },
    [setEdges],
  );

  // Auto-save canvas + title
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      return;
    }
    setSaveState("unsaved");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSaveState("saving");
      try {
        const response = await fetch(`/api/worlds/${world.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: bookTitle, canvas: { nodes, edges } }),
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setSaveState(response.ok ? "saved" : "unsaved");
      } catch {
        if (!controller.signal.aborted) setSaveState("unsaved");
      }
    }, 800);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [nodes, edges, bookTitle, world.id]);

  function addNode(type: EntityType, position?: { x: number; y: number }, act: ActId = "act1") {
    const meta = entityMeta[type];
    const id = `n-${crypto.randomUUID()}`;
    const newNode: StoryNode = {
      id,
      type: "story",
      position: position ?? { x: 350 + Math.random() * 180, y: 220 + Math.random() * 120 },
      data: {
        label: `New ${meta.label}`,
        subtitle: meta.label,
        type,
        climate: "Unknown",
        population: "Unknown",
        ruler: "Unknown",
        status: "Idea",
        act,
        tension: 5,
        sceneCode: `${act === "act1" ? "1" : act === "act2" ? "2" : act === "act3" ? "3" : "0"}.0${nodes.length + 1}`,
        pov: "Narrator",
        wordCount: 1000,
        tags: [],
        description: "",
      },
    };
    setNodes((current) => [...current, newNode]);
    setSelectedId(id);
    setSelectedEdgeId(null);
    setInspectorMode("place");
    setRightOpen(true);
    setFitRequest((current) => current + 1);
  }

  function autoLayout() {
    if (!nodes.length) return;
    const cols = Math.max(2, Math.ceil(Math.sqrt(nodes.length)));
    const spacingX = 310;
    const spacingY = 175;
    setNodes((current) =>
      current.map((node, index) => ({
        ...node,
        position: { x: 100 + (index % cols) * spacingX, y: 100 + Math.floor(index / cols) * spacingY },
      })),
    );
    setFitRequest((current) => current + 1);
  }

  function focusSearchMatch() {
    const q = canvasSearch.trim().toLowerCase();
    if (!q || !flow) return;
    const match = nodes.find((node) =>
      `${node.data.label} ${node.data.subtitle} ${node.data.type} ${node.data.status || ""} ${(node.data.tags || []).join(" ")}`.toLowerCase().includes(q),
    );
    if (match) {
      setSelectedId(match.id);
      setInspectorMode("place");
      setRightOpen(true);
      void flow.setCenter(match.position.x + 115, match.position.y + 40, { zoom: 1.05, duration: 350 });
    }
  }

  function loadCanvas(next: { nodes: StoryNode[]; edges: StoryEdge[] }, append: boolean) {
    if (append && nodes.length) {
      const offset = Math.max(...nodes.map((node) => node.position.x)) + 280 - Math.min(...next.nodes.map((node) => node.position.x));
      next = { ...next, nodes: next.nodes.map((node) => ({ ...node, position: { ...node.position, x: node.position.x + offset } })) };
    }
    setNodes((current) => (append ? [...current, ...next.nodes] : next.nodes));
    setEdges((current) => (append ? [...current, ...next.edges] : next.edges));
    setSelectedId(next.nodes[0]?.id ?? null);
    setSelectedEdgeId(null);
    setInspectorMode("place");
    setLore("");
    setShowTemplates(false);
    setFitRequest((current) => current + 1);
  }

  function applyTemplate(template: WorldTemplate) {
    const append = nodes.length > 0 && !window.confirm("Replace the current canvas with this template? Choose Cancel to add it alongside your existing places.");
    loadCanvas(instantiateTemplate(template), append);
  }

  function quickFill() {
    loadCanvas(quickFillCanvas(6, world.genre), nodes.length > 0);
  }

  function updateNodeById<K extends keyof StoryNodeData>(id: string, key: K, value: StoryNodeData[K]) {
    setNodes((current) =>
      current.map((node) => (node.id === id ? { ...node, data: { ...node.data, [key]: value } } : node)),
    );
  }

  function updateSelected<K extends keyof StoryNodeData>(key: K, value: StoryNodeData[K]) {
    if (!selectedId) return;
    updateNodeById(selectedId, key, value);
  }

  function addTagToSelected(raw: string) {
    if (!selected) return;
    const tag = raw.trim().replace(/^#/, "");
    if (!tag) return;
    const currentTags = Array.isArray(selected.data.tags) ? selected.data.tags : [];
    if (!currentTags.includes(tag)) updateSelected("tags", [...currentTags, tag]);
    setTagDraft("");
  }

  function removeTagFromSelected(tag: string) {
    if (!selected) return;
    const currentTags = Array.isArray(selected.data.tags) ? selected.data.tags : [];
    updateSelected("tags", currentTags.filter((item) => item !== tag));
  }

  function deleteSelected() {
    if (!selectedId) return;
    setNodes((current) => current.filter((node) => node.id !== selectedId));
    setEdges((current) => current.filter((edge) => edge.source !== selectedId && edge.target !== selectedId));
    setSelectedId(null);
    setLore("");
    setFitRequest((current) => current + 1);
  }

  function addConnection(source: string, target: string, kind: ConnectionKind, label: string) {
    const edge = makeConnection(source, target, kind, label);
    setEdges((current) => [...current, edge]);
    selectConnection(edge.id);
  }

  function updateConnection(id: string, update: Partial<StoryEdge>) {
    setEdges((current) => current.map((edge) => (edge.id === id ? { ...edge, ...update } : edge)));
  }

  function deleteConnection(id: string) {
    setEdges((current) => current.filter((edge) => edge.id !== id));
    if (selectedEdgeId === id) setSelectedEdgeId(null);
  }

  function onDragStart(event: React.DragEvent, type: EntityType) {
    event.dataTransfer.setData("application/storycanvas", type);
    event.dataTransfer.effectAllowed = "move";
  }

  function onDrop(event: React.DragEvent) {
    event.preventDefault();
    const type = event.dataTransfer.getData("application/storycanvas") as EntityType;
    if (!type || !flow || !entityMeta[type]) return;
    addNode(type, flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }));
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify({ world: bookTitle, exportedAt: new Date().toISOString(), nodes, edges }, null, 2)], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `${bookTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-outline.json`;
    anchor.click();
    URL.revokeObjectURL(href);
  }

  function exportMarkdown() {
    const lines = [`# ${bookTitle}`, `*${world.genre}*`, ""];
    for (const act of ACTS) {
      const actNodes = nodes.filter((n) => (n.data.act || "act1") === act.id);
      if (!actNodes.length) continue;
      lines.push(`## ${act.title}`, "");
      for (const n of actNodes) {
        lines.push(`### ${n.data.sceneCode ? `${n.data.sceneCode} — ` : ""}${n.data.label} (${n.data.subtitle})`);
        if (n.data.pov) lines.push(`- **POV:** ${n.data.pov}`);
        if (n.data.tension) lines.push(`- **Tension:** ${n.data.tension}/10`);
        if (n.data.description) lines.push("", n.data.description);
        lines.push("");
      }
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `${bookTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-outline.md`;
    anchor.click();
    URL.revokeObjectURL(href);
  }

  async function generateLore() {
    if (!selected) return;
    setLore("");
    setGenerating(true);
    try {
      const response = await fetch("/api/ai/lore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ worldId: world.id, node: selected.data, prompt }),
      });
      if (!response.ok || !response.body) throw new Error("Could not generate lore");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setLore((current) => current + decoder.decode(value, { stream: true }));
      }
    } catch {
      setLore("The archive is quiet right now. Please try the generation again.");
    } finally {
      setGenerating(false);
    }
  }

  const miniMapColor = useCallback((node: StoryNode) => entityMeta[node.data.type]?.color || "#E2B86B", []);
  const saveLabel = saveState === "saving" ? "Saving" : saveState === "saved" ? "Saved" : "Unsaved";

  // Telemetry calculations
  const totalWords = useMemo(
    () => nodes.reduce((sum, n) => sum + (Number(n.data.wordCount) || 1200), 0),
    [nodes],
  );
  const actCounts = useMemo(() => {
    const counts = { inbox: 0, act1: 0, act2: 0, act3: 0 };
    for (const n of nodes) {
      const a = (n.data.act || "act1") as ActId;
      counts[a] = (counts[a] || 0) + 1;
    }
    return counts;
  }, [nodes]);

  // Pacing curve data
  const pacingNodes = useMemo(() => {
    const order: Record<ActId, number> = { inbox: 0, act1: 1, act2: 2, act3: 3 };
    return [...nodes].sort((a, b) => order[(a.data.act || "act1") as ActId] - order[(b.data.act || "act1") as ActId]);
  }, [nodes]);

  const highTensionStreak = useMemo(() => {
    let streak = 0;
    for (const n of pacingNodes) {
      if ((Number(n.data.tension) || 5) >= 8) {
        streak++;
        if (streak >= 2) return true;
      } else {
        streak = 0;
      }
    }
    return false;
  }, [pacingNodes]);

  const cmdResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    return nodes.filter((n) => !q || `${n.data.label} ${n.data.subtitle} ${n.data.type}`.toLowerCase().includes(q));
  }, [nodes, cmdQuery]);

  return (
    <div className="studio-shell">
      {/* Minimal Glassmorphic TopBar */}
      <header className="studio-topbar">
        <div className="studio-title-group">
          <Link href="/" className="studio-back" title="Back to worlds"><ArrowLeft size={15} /></Link>
          <input
            className="inline-book-title"
            value={bookTitle}
            onChange={(e) => setBookTitle(e.target.value)}
            aria-label="Book or world title"
          />
          <span className="save-dot-pill" role="status">
            <span className={`save-dot ${saveState}`} />
            {saveLabel}
          </span>
        </div>

        <nav className="segmented-nav" aria-label="Workspace view">
          <button className={viewMode === "board" ? "active" : ""} onClick={() => setViewMode("board")}>
            <Columns3 size={14} /><span>Board</span>
          </button>
          <button className={viewMode === "canvas" ? "active" : ""} onClick={() => setViewMode("canvas")}>
            <Network size={14} /><span>Canvas</span>
          </button>
          <button className={viewMode === "pacing" ? "active" : ""} onClick={() => setViewMode("pacing")}>
            <Activity size={14} /><span>Pacing</span>
          </button>
        </nav>

        <div className="studio-actions">
          <button type="button" className="cmd-trigger" onClick={() => { setShowCommand(true); setCmdQuery(""); }}>
            <Command size={13} /><span>Search</span><kbd>Ctrl K</kbd>
          </button>
          <button type="button" className="secondary-button" onClick={() => setShowTemplates(true)} title="Templates">
            <LayoutTemplate size={14} /><span>Templates</span>
          </button>
          <button type="button" className="secondary-button" onClick={exportMarkdown} title="Export Markdown outline">
            <FileText size={14} /><span>Outline</span>
          </button>
          <button type="button" className="secondary-button" onClick={exportJson} title="Export JSON backup">
            <Download size={14} />
          </button>
          <button
            type="button"
            className="secondary-button"
            style={rightOpen && inspectorMode === "connections" ? { borderColor: "var(--border-focus)", color: "var(--accent-amber)" } : undefined}
            onClick={() => {
              if (rightOpen && inspectorMode === "connections") setRightOpen(false);
              else {
                setInspectorMode("connections");
                setRightOpen(true);
              }
            }}
          >
            <Link2 size={14} /><span className="tabular-nums">{edges.length}</span>
          </button>
          <button type="button" className="primary-button" onClick={() => addNode("city", undefined, "act1")}>
            <Plus size={14} /><span>New Scene</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Stage */}
      <div className="studio-stage">
        {viewMode === "board" && (
          <div className="board-view" aria-label="Act corkboard">
            {ACTS.map((act) => {
              const colNodes = nodes.filter((n) => (n.data.act || "act1") === act.id);
              return (
                <section
                  key={act.id}
                  className={`board-column ${dragOverAct === act.id ? "drag-over" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverAct(act.id);
                  }}
                  onDragLeave={() => setDragOverAct(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverAct(null);
                    const draggedId = e.dataTransfer.getData("text/scene-id");
                    if (draggedId) updateNodeById(draggedId, "act", act.id);
                  }}
                >
                  <div className="board-col-header">
                    <strong style={{ color: act.accent }}>{act.title}</strong>
                    <span>{colNodes.length} {colNodes.length === 1 ? "beat" : "beats"}</span>
                  </div>
                  <div className="board-col-list">
                    {colNodes.map((node) => {
                      const meta = entityMeta[node.data.type] || entityMeta.city;
                      const tension = Number(node.data.tension) || 5;
                      return (
                        <article
                          key={node.id}
                          draggable
                          onDragStart={(e) => e.dataTransfer.setData("text/scene-id", node.id)}
                          onClick={() => {
                            setSelectedId(node.id);
                            setInspectorMode("place");
                            setRightOpen(true);
                          }}
                          className={`scene-card ${selectedId === node.id ? "selected" : ""}`}
                          style={{ "--card-accent": meta.color } as React.CSSProperties}
                        >
                          <div className="scene-card-top">
                            <span className="scene-code">{node.data.sceneCode || meta.label}</span>
                            <span className="scene-status">{node.data.status || "Outlined"}</span>
                          </div>
                          <h4>{node.data.label}</h4>
                          {node.data.description && <p>{node.data.description}</p>}
                          <div className="scene-card-footer">
                            <span>{node.data.pov || node.data.subtitle}</span>
                            <div className="tension-pips" title={`Tension: ${tension}/10`} onClick={(e) => e.stopPropagation()}>
                              {Array.from({ length: 10 }).map((_, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  aria-label={`Set tension ${idx + 1}`}
                                  className={`tension-pip ${idx < tension ? "filled" : ""}`}
                                  onClick={() => updateNodeById(node.id, "tension", idx + 1)}
                                />
                              ))}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                    <button
                      type="button"
                      className="secondary-button"
                      style={{ width: "100%", borderStyle: "dashed" }}
                      onClick={() => addNode("city", undefined, act.id)}
                    >
                      <Plus size={13} /> Add to {act.title.split(":")[0]}
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {viewMode === "canvas" && (
          <main className="flow-wrap" aria-label="Interactive spatial canvas" onDrop={onDrop} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }}>
            <div className="canvas-floating-tools">
              <div className="canvas-search">
                <Search size={13} />
                <input
                  value={canvasSearch}
                  onChange={(e) => setCanvasSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && focusSearchMatch()}
                  placeholder="Filter nodes or tags..."
                  aria-label="Filter canvas nodes"
                />
                {canvasSearch && (
                  <button type="button" aria-label="Clear search" onClick={() => setCanvasSearch("")}>
                    <X size={12} />
                  </button>
                )}
              </div>
              <button type="button" className="secondary-button" style={{ height: 32 }} onClick={() => setFitRequest((c) => c + 1)}>
                <ScanLine size={13} /> Fit
              </button>
              <button type="button" className="secondary-button" style={{ height: 32 }} onClick={autoLayout}>
                <LayoutGrid size={13} /> Auto-layout
              </button>
            </div>

            <ReactFlow<StoryNode, StoryEdge>
              nodes={visibleNodes}
              edges={visibleEdges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onInit={setFlow}
              onNodeClick={(_, node) => {
                setSelectedId(node.id);
                setSelectedEdgeId(null);
                setInspectorMode("place");
                setRightOpen(true);
                setLore("");
              }}
              onEdgeClick={(_, edge) => selectConnection(edge.id)}
              onPaneClick={() => {
                setSelectedId(null);
                setSelectedEdgeId(null);
              }}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              fitView
              fitViewOptions={{ padding: 0.22 }}
              minZoom={0.12}
              maxZoom={1.8}
              connectionRadius={28}
              connectOnClick
              isValidConnection={(connection) => connection.source !== connection.target}
              connectionLineStyle={{ stroke: "#E2B86B", strokeWidth: 2 }}
              defaultEdgeOptions={{ type: "storyConnection", interactionWidth: 28 }}
            >
              <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="rgba(255, 255, 255, 0.05)" />
              <Controls position="bottom-left" showInteractive={false} />
              <MiniMap position="bottom-right" nodeColor={miniMapColor} maskColor="rgba(14, 15, 18, 0.78)" pannable zoomable />
              <FitCanvas request={fitRequest} />
            </ReactFlow>

            {nodes.length === 0 && (
              <div className="canvas-empty">
                <div className="empty-inner">
                  <span className="empty-badge"><Map size={22} /></span>
                  <p className="eyebrow">A blank draft awaits</p>
                  <h2>Fill your story canvas</h2>
                  <p className="empty-sub">Start from a ready-made outline, generate one, or place your first scene below.</p>
                  <div className="empty-actions">
                    <button className="primary-button" onClick={() => setShowTemplates(true)}><LayoutTemplate size={14} /> Browse templates</button>
                    <button className="secondary-button" onClick={quickFill}><Shuffle size={14} /> Quick-fill</button>
                    <button className="secondary-button" onClick={() => addNode("city")}><Plus size={14} /> Add first scene</button>
                  </div>
                  <div className="empty-templates">
                    {worldTemplates.map((template) => (
                      <button key={template.id} onClick={() => applyTemplate(template)} style={{ "--tpl": template.accent } as React.CSSProperties}>
                        <strong>{template.name}</strong>
                        <small>{template.tagline}</small>
                        <em>{template.nodes.length} places · {template.edges.length} links</em>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </main>
        )}

        {viewMode === "pacing" && (
          <div className="pacing-view" aria-label="Timeline and pacing curve">
            <section className="pacing-curve-card">
              <div className="pacing-curve-header">
                <h3>Narrative Tension Curve</h3>
                {highTensionStreak && <span className="pacing-alert">High-tension streak detected (2+ consecutive beats ≥ 8)</span>}
              </div>
              {pacingNodes.length > 0 ? (
                <svg viewBox="0 0 800 180" style={{ width: "100%", height: 180, display: "block" }}>
                  <line x1="0" y1="90" x2="800" y2="90" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
                  {(() => {
                    const pts = pacingNodes.map((n, i) => {
                      const x = pacingNodes.length === 1 ? 400 : 40 + (i / (pacingNodes.length - 1)) * 720;
                      const t = Number(n.data.tension) || 5;
                      const y = 160 - (t / 10) * 135;
                      return { x, y, n, t };
                    });
                    const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
                    const area = `40,165 ${poly} ${pts[pts.length - 1].x},165`;
                    return (
                      <>
                        <polygon points={area} fill="rgba(226, 184, 107, 0.12)" />
                        <polyline points={poly} fill="none" stroke="#E2B86B" strokeWidth="2.5" strokeLinejoin="round" />
                        {pts.map(({ x, y, n, t }) => (
                          <g
                            key={n.id}
                            style={{ cursor: "pointer" }}
                            onClick={() => {
                              setSelectedId(n.id);
                              setInspectorMode("place");
                              setRightOpen(true);
                            }}
                          >
                            <circle cx={x} cy={y} r="6" fill={t >= 8 ? "#D46A5B" : "#E2B86B"} stroke="#0E0F12" strokeWidth="2" />
                            <text x={x} y={y - 12} textAnchor="middle" fill="#F1EEE8" fontSize="10" fontFamily="var(--font-mono)">
                              {n.data.label.slice(0, 12)} ({t})
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              ) : (
                <p style={{ color: "var(--text-muted)", fontSize: 13 }}>Add scenes to visualize your pacing curve.</p>
              )}
            </section>

            <section className="pacing-strip">
              {pacingNodes.map((node) => {
                const t = Number(node.data.tension) || 5;
                return (
                  <article
                    key={node.id}
                    className="pacing-beat"
                    onClick={() => {
                      setSelectedId(node.id);
                      setInspectorMode("place");
                      setRightOpen(true);
                    }}
                  >
                    <div className="scene-card-top">
                      <span className="scene-code">{node.data.sceneCode || node.data.act || "Act I"}</span>
                      <span className="scene-status tabular-nums">Tension {t}/10</span>
                    </div>
                    <strong style={{ fontFamily: "var(--font-display)", fontSize: 16 }}>{node.data.label}</strong>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={t}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateNodeById(node.id, "tension", Number(e.target.value))}
                      aria-label={`Tension for ${node.data.label}`}
                    />
                  </article>
                );
              })}
            </section>
          </div>
        )}

        {/* Slide-Over Scene / Entity Inspector */}
        {rightOpen && (
          <aside className="floating-inspector">
            <div className="inspector-header">
              <div>
                <span className="eyebrow">Inspector</span>
                <strong>{inspectorMode === "connections" ? "Story Threads" : selected ? "Scene & Entity Dossier" : "Notes"}</strong>
              </div>
              <button aria-label="Close inspector" onClick={() => setRightOpen(false)}><X size={15} /></button>
            </div>
            {inspectorMode === "connections" ? (
              <ConnectionsPanel
                nodes={nodes}
                edges={edges}
                selectedId={selectedEdgeId}
                onSelect={selectConnection}
                onAdd={addConnection}
                onUpdate={updateConnection}
                onDelete={deleteConnection}
              />
            ) : selected ? (
              <div className="inspector-scroll">
                <div className="selected-summary">
                  <span className="large-node-icon" style={{ color: entityMeta[selected.data.type]?.color }}>
                    {selected.data.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={selected.data.avatar} alt={selected.data.label} className="node-avatar-img" />
                    ) : (
                      (() => {
                        const Icon = icons[selected.data.type] || MapPin;
                        return <Icon size={20} />;
                      })()
                    )}
                  </span>
                  <div>
                    <strong>{selected.data.label}</strong>
                    <small>{selected.data.subtitle} · {relatedEdges.length} {relatedEdges.length === 1 ? "thread" : "threads"}</small>
                    <span className="node-coord">X:{Math.round(selected.position.x)} · Y:{Math.round(selected.position.y)}</span>
                  </div>
                </div>

                <div className="form-grid">
                  <label className="span-two">Title<input value={selected.data.label} onChange={(e) => updateSelected("label", e.target.value)} /></label>
                  <label>
                    Act
                    <select value={selected.data.act || "act1"} onChange={(e) => updateSelected("act", e.target.value as ActId)}>
                      {ACTS.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                    </select>
                  </label>
                  <label>
                    Status
                    <select value={selected.data.status || "Outlined"} onChange={(e) => updateSelected("status", e.target.value)}>
                      <option>Idea</option>
                      <option>Outlined</option>
                      <option>Drafting</option>
                      <option>Revised</option>
                    </select>
                  </label>
                  <label>Scene code<input value={selected.data.sceneCode || ""} onChange={(e) => updateSelected("sceneCode", e.target.value)} placeholder="1.01" /></label>
                  <label>POV<input value={selected.data.pov || ""} onChange={(e) => updateSelected("pov", e.target.value)} placeholder="Character" /></label>
                  <label>
                    Tension ({selected.data.tension ?? 5}/10)
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={Number(selected.data.tension) || 5}
                      onChange={(e) => updateSelected("tension", Number(e.target.value))}
                    />
                  </label>
                  <label>
                    Word count
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={Number(selected.data.wordCount) || 0}
                      onChange={(e) => updateSelected("wordCount", Number(e.target.value))}
                    />
                  </label>
                  <label className="span-two">Kind / Role<input value={selected.data.subtitle} onChange={(e) => updateSelected("subtitle", e.target.value)} /></label>
                  <label><CloudSun size={12} /> Climate<input value={selected.data.climate || ""} onChange={(e) => updateSelected("climate", e.target.value)} /></label>
                  <label><Users size={12} /> Population<input value={selected.data.population || ""} onChange={(e) => updateSelected("population", e.target.value)} /></label>
                  <label className="span-two"><Flag size={12} /> Ruler or faction<input value={selected.data.ruler || ""} onChange={(e) => updateSelected("ruler", e.target.value)} /></label>
                  <label className="span-two">
                    <ImageIcon size={12} /> Moodboard / avatar URL
                    <input value={selected.data.avatar || ""} onChange={(e) => updateSelected("avatar", e.target.value)} placeholder="https://..." />
                  </label>
                  <label className="span-two">
                    <Tag size={12} /> Tags (press Enter)
                    <input
                      value={tagDraft}
                      onChange={(e) => setTagDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          addTagToSelected(tagDraft);
                        }
                      }}
                      placeholder="e.g. Foreshadowing, Climax"
                    />
                    {Array.isArray(selected.data.tags) && selected.data.tags.length > 0 && (
                      <div className="tag-chips">
                        {selected.data.tags.map((tag) => (
                          <span key={tag} className="tag-chip">
                            {tag}
                            <button type="button" aria-label={`Remove ${tag}`} onClick={() => removeTagFromSelected(tag)}><X size={10} /></button>
                          </span>
                        ))}
                      </div>
                    )}
                  </label>
                  <label className="span-two">
                    Synopsis &amp; beats
                    <textarea rows={3} value={selected.data.description || ""} onChange={(e) => updateSelected("description", e.target.value)} placeholder="Scene synopsis or worldbuilding notes..." />
                  </label>
                </div>

                <section className="node-connections">
                  <div>
                    <strong><Link2 size={13} /> Connected threads</strong>
                    <button onClick={() => { setInspectorMode("connections"); setRightOpen(true); }}>Manage</button>
                  </div>
                  {relatedEdges.map((edge) => {
                    const other = nodes.find((node) => node.id === (edge.source === selectedId ? edge.target : edge.source));
                    return (
                      <button key={edge.id} className="node-route" onClick={() => selectConnection(edge.id)}>
                        <span style={{ background: connectionKinds[connectionKindOf(edge)].color }} />
                        <div>
                          <strong>{other?.data.label || "Missing"}</strong>
                          <small>{typeof edge.label === "string" ? edge.label : "Thread"}</small>
                        </div>
                        <ArrowRight size={13} />
                      </button>
                    );
                  })}
                  {!relatedEdges.length && <p>No threads yet. Use Manage to link scenes or places.</p>}
                </section>

                <section className="ai-section">
                  <div className="ai-title"><span><WandSparkles size={14} /> Lore studio</span><small>AI Assistant</small></div>
                  <p>Expand this beat into atmospheric history, prose hooks, or sensory detail.</p>
                  <textarea rows={2} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Optional direction..." />
                  <button className="generate-button" onClick={generateLore} disabled={generating}>
                    <Sparkles size={14} />{generating ? "Writing…" : lore ? "Regenerate lore" : "Generate lore"}
                  </button>
                  {(lore || generating) && (
                    <div className="lore-card">
                      {lore ? <MarkdownLore text={lore} /> : <div className="lore-loading"><i /><span>Consulting archive…</span></div>}
                    </div>
                  )}
                </section>

                <button className="delete-node" onClick={deleteSelected}><Trash2 size={14} /> Delete scene</button>
              </div>
            ) : (
              <div className="nothing-selected">
                <MapPin size={22} />
                <h3>Select a scene or place</h3>
                <p>Click any card on the board, canvas, or pacing curve to edit its dossier.</p>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Telemetry & Creation Dock */}
      <footer className="bottom-telemetry-dock">
        <div className="telemetry-stats">
          <span>{nodes.length} {nodes.length === 1 ? "scene" : "scenes"}</span>
          <span>{totalWords.toLocaleString()} words</span>
          <div className="act-ratio-bar" title={`Act I: ${actCounts.act1} · Act II: ${actCounts.act2} · Act III: ${actCounts.act3}`}>
            {nodes.length > 0 && (
              <>
                <span style={{ width: `${(actCounts.act1 / nodes.length) * 100}%`, background: "#E2B86B" }} />
                <span style={{ width: `${(actCounts.act2 / nodes.length) * 100}%`, background: "#D46A5B" }} />
                <span style={{ width: `${(actCounts.act3 / nodes.length) * 100}%`, background: "#6EA68A" }} />
              </>
            )}
          </div>
        </div>

        <div className="dock-entities" aria-label="Quick add entities">
          {palette.map(({ type, label }) => {
            const Icon = icons[type];
            return (
              <button
                key={type}
                type="button"
                className="dock-item"
                style={{ "--dock-color": entityMeta[type].color } as React.CSSProperties}
                draggable
                onDragStart={(e) => onDragStart(e, type)}
                onClick={() => addNode(type)}
              >
                <span className="dock-dot"><Icon size={13} /></span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <span className="attribution-mark">Ravoori Rithin 2026</span>
      </footer>

      {/* Command Palette (Cmd/Ctrl + K) */}
      {showCommand && (
        <div className="modal-backdrop" onMouseDown={() => setShowCommand(false)}>
          <div className="cmd-palette" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Command palette">
            <div className="cmd-input-row">
              <Search size={16} />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to scene, switch view, or run action..."
              />
              <button type="button" className="icon-button" onClick={() => setShowCommand(false)}><X size={15} /></button>
            </div>
            <div className="cmd-list">
              <button className="cmd-item" onClick={() => { setViewMode("board"); setShowCommand(false); }}>
                <span><Columns3 size={14} /> Switch to Board View</span><small>View</small>
              </button>
              <button className="cmd-item" onClick={() => { setViewMode("canvas"); setShowCommand(false); }}>
                <span><Network size={14} /> Switch to Spatial Canvas</span><small>View</small>
              </button>
              <button className="cmd-item" onClick={() => { setViewMode("pacing"); setShowCommand(false); }}>
                <span><Activity size={14} /> Switch to Pacing Curve</span><small>View</small>
              </button>
              <button className="cmd-item" onClick={() => { exportMarkdown(); setShowCommand(false); }}>
                <span><FileText size={14} /> Export Markdown Outline</span><small>Action</small>
              </button>
              <button className="cmd-item" onClick={() => { exportJson(); setShowCommand(false); }}>
                <span><Download size={14} /> Export JSON Backup</span><small>Action</small>
              </button>
              {cmdResults.map((node) => (
                <button
                  key={node.id}
                  className="cmd-item"
                  onClick={() => {
                    setSelectedId(node.id);
                    setInspectorMode("place");
                    setRightOpen(true);
                    setShowCommand(false);
                    if (viewMode === "canvas" && flow) {
                      void flow.setCenter(node.position.x + 115, node.position.y + 40, { zoom: 1.05, duration: 300 });
                    }
                  }}
                >
                  <span><MapPin size={14} style={{ color: entityMeta[node.data.type]?.color }} /> {node.data.label}</span>
                  <small>{node.data.sceneCode || node.data.subtitle}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showTemplates && (
        <div className="modal-backdrop" onMouseDown={() => setShowTemplates(false)}>
          <div className="templates-modal" onMouseDown={(event) => event.stopPropagation()}>
            <button type="button" className="modal-close" aria-label="Close templates" onClick={() => setShowTemplates(false)}><X size={16} /></button>
            <span className="modal-icon"><LayoutTemplate size={19} /></span>
            <p className="eyebrow">Jump-start your outline</p>
            <h2>Story templates</h2>
            <p className="templates-sub">Drop in a themed set of scenes and threads. If your workspace already has nodes, you’ll be asked whether to replace or add to them.</p>
            <div className="templates-grid">
              {worldTemplates.map((template) => (
                <button key={template.id} className="template-card" onClick={() => applyTemplate(template)} style={{ "--tpl": template.accent } as React.CSSProperties}>
                  <span className="template-swatch" />
                  <strong>{template.name}</strong>
                  <small>{template.tagline}</small>
                  <em>{template.nodes.length} places · {template.edges.length} connections</em>
                </button>
              ))}
              <button className="template-card ghost" onClick={quickFill}>
                <span className="template-swatch shuffle"><Shuffle size={17} /></span>
                <strong>Surprise me</strong>
                <small>Generate a random assortment of places to remix.</small>
                <em>6 places · auto-linked</em>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
