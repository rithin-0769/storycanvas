"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight, ArrowUpRight, Check, Clock3, Compass, Database, Grid2X2, Layers,
  LayoutGrid, Library, Link2, List, LogIn, LogOut, MapPin, Plus, Search, Settings,
  Sparkles, Trash2, X,
} from "lucide-react";
import { entityMeta, instantiateTemplate, worldTemplates, type EntityType, type StoryEdge, type StoryNode } from "@/lib/story-data";
import WorldConstellation from "@/components/world-constellation";

type World = {
  id: number;
  title: string;
  genre: string;
  description: string;
  coverColor: string;
  updatedAt: string;
  canvas?: { nodes?: StoryNode[]; edges?: StoryEdge[] };
};

type SessionUser = {
  id: number;
  email: string;
  name: string;
};

type NavTab = "worlds" | "library" | "settings";
type SortOption = "recent" | "title" | "places";
type ViewMode = "grid" | "list";

const colorArt: Record<string, string> = {
  ember: "border-[#E2B86B]/25",
  cosmos: "border-[#6F8EB5]/25",
  ocean: "border-[#6EA68A]/25",
  desert: "border-[#D46A5B]/25",
  violet: "border-[#E2B86B]/25",
};

const swatchColors: Record<string, string> = {
  ember: "#E2B86B",
  cosmos: "#6F8EB5",
  ocean: "#6EA68A",
  desert: "#D46A5B",
  violet: "#9CA0AA",
};

function timeAgo(date: string) {
  const diff = Math.max(1, Date.now() - new Date(date).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return mins <= 1 ? "Just now" : `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "SC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function trackSpotlight(event: React.MouseEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  event.currentTarget.style.setProperty("--mx", `${x.toFixed(1)}%`);
  event.currentTarget.style.setProperty("--my", `${y.toFixed(1)}%`);
}

export default function Dashboard() {
  const router = useRouter();
  const [worlds, setWorlds] = useState<World[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>("worlds");

  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const [libraryQuery, setLibraryQuery] = useState("");
  const [libraryType, setLibraryType] = useState<string>("all");

  const [authorName, setAuthorName] = useState("Alex Morgan");
  const [defaultGenre, setDefaultGenre] = useState("Epic Fantasy");
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Auth & DB mode
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [dbMode, setDbMode] = useState<"neon-postgres" | "local">("local");
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [newGenre, setNewGenre] = useState("Epic Fantasy");
  const [newDescription, setNewDescription] = useState("");
  const [coverColor, setCoverColor] = useState("cosmos");
  const [templateId, setTemplateId] = useState("fantasy-realm");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    try {
      const savedAuthor = localStorage.getItem("storycanvas.authorName");
      const savedGenre = localStorage.getItem("storycanvas.defaultGenre");
      if (savedAuthor) setAuthorName(savedAuthor);
      if (savedGenre) {
        setDefaultGenre(savedGenre);
        setNewGenre(savedGenre);
      }
    } catch {
      // Ignore storage errors
    }
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setSessionUser(data.user);
          setAuthorName(data.user.name);
        }
        if (data?.dbMode) setDbMode(data.dbMode);
      })
      .catch(() => {});

    fetch("/api/worlds")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setWorlds)
      .catch(() => setWorlds([]))
      .finally(() => setLoading(false));
  }, []);

  async function refreshWorlds() {
    setLoading(true);
    try {
      const r = await fetch("/api/worlds");
      if (r.ok) setWorlds(await r.json());
    } finally {
      setLoading(false);
    }
  }

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: authMode, name: authName, email: authEmail, password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Could not sign in.");
        return;
      }
      setSessionUser(data.user);
      setAuthorName(data.user.name);
      setShowAuth(false);
      setAuthPassword("");
      await refreshWorlds();
    } catch {
      setAuthError("Network error. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setSessionUser(null);
    setAuthorName("Alex Morgan");
    await refreshWorlds();
  }

  const totalPlaces = useMemo(
    () => worlds.reduce((sum, w) => sum + (w.canvas?.nodes?.length ?? 0), 0),
    [worlds],
  );

  const genres = useMemo(
    () => ["All", ...Array.from(new Set(worlds.map((w) => w.genre)))],
    [worlds],
  );

  const spotlightWorld = useMemo(() => {
    if (!worlds.length) return null;
    return [...worlds].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];
  }, [worlds]);

  const filtered = useMemo(() => {
    const matches = worlds.filter((world) => {
      const matchesText = `${world.title} ${world.description} ${world.genre}`.toLowerCase().includes(query.toLowerCase());
      return matchesText && (genre === "All" || world.genre === genre);
    });
    return [...matches].sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "places") return (b.canvas?.nodes?.length ?? 0) - (a.canvas?.nodes?.length ?? 0);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [worlds, query, genre, sortBy]);

  const allLoreEntries = useMemo(() => {
    const entries: Array<{ worldId: number; worldTitle: string; node: StoryNode }> = [];
    for (const world of worlds) {
      for (const node of world.canvas?.nodes ?? []) {
        entries.push({ worldId: world.id, worldTitle: world.title, node });
      }
    }
    return entries.filter(({ worldTitle, node }) => {
      const matchesType = libraryType === "all" || node.data.type === libraryType;
      const haystack = `${node.data.label} ${node.data.subtitle} ${node.data.description || ""} ${(node.data.tags || []).join(" ")} ${worldTitle}`.toLowerCase();
      return matchesType && haystack.includes(libraryQuery.toLowerCase());
    });
  }, [worlds, libraryQuery, libraryType]);

  async function createWorld(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      const response = await fetch("/api/worlds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          genre: newGenre,
          description: newDescription.trim() || "A new world waiting to be discovered.",
          coverColor,
        }),
      });
      const created: World = await response.json();

      const chosenTemplate = worldTemplates.find((tpl) => tpl.id === templateId);
      if (chosenTemplate) {
        const canvas = instantiateTemplate(chosenTemplate);
        await fetch(`/api/worlds/${created.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ canvas }),
        });
        created.canvas = canvas;
      }

      setWorlds((current) => [created, ...current]);
      setTitle("");
      setNewDescription("");
      setShowCreate(false);
      router.push(`/world/${created.id}`);
    } finally {
      setCreating(false);
    }
  }

  async function deleteWorld(id: number) {
    if (!window.confirm("Delete this world and its canvas? This cannot be undone.")) return;
    const response = await fetch(`/api/worlds/${id}`, { method: "DELETE" });
    if (response.ok) setWorlds((current) => current.filter((world) => world.id !== id));
  }

  function saveSettings(event: React.FormEvent) {
    event.preventDefault();
    try {
      localStorage.setItem("storycanvas.authorName", authorName.trim() || "Alex Morgan");
      localStorage.setItem("storycanvas.defaultGenre", defaultGenre);
    } catch {
      // Ignore storage errors
    }
    setNewGenre(defaultGenre);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2400);
  }

  const initials = getInitials(authorName);

  return (
    <div className="app-shell">
      <header className="topbar-nav">
        <div className="brand-lockup">
          <span className="brand-mark"><Sparkles size={16} /></span>
          <span>Storycanvas</span>
        </div>

        <nav className="segmented-nav" aria-label="Main navigation">
          <button className={activeTab === "worlds" ? "active" : ""} onClick={() => setActiveTab("worlds")}>
            <Grid2X2 size={15} /><span>Worlds</span><span className="nav-badge">{worlds.length}</span>
          </button>
          <button className={activeTab === "library" ? "active" : ""} onClick={() => setActiveTab("library")}>
            <Library size={15} /><span>Lore library</span><span className="nav-badge">{totalPlaces}</span>
          </button>
          <button className={activeTab === "settings" ? "active" : ""} onClick={() => setActiveTab("settings")}>
            <Settings size={15} /><span>Settings</span>
          </button>
        </nav>

        <div className="topbar-right">
          <span className="metric-chip" title={dbMode === "neon-postgres" ? "Connected to Vercel Neon Postgres" : "Local fallback storage (set POSTGRES_URL for Neon)"}>
            <Database size={12} /> {dbMode === "neon-postgres" ? "Neon" : "Local"}
          </span>
          <button className="primary-button" onClick={() => setShowCreate(true)}>
            <Plus size={15} /> New world
          </button>
          {sessionUser ? (
            <>
              <button className="avatar-pill" onClick={() => setActiveTab("settings")} title={sessionUser.email}>
                <span className="avatar">{initials}</span>
                <span>{sessionUser.name}</span>
              </button>
              <button className="secondary-button" onClick={signOut} title="Sign out">
                <LogOut size={14} /><span>Sign out</span>
              </button>
            </>
          ) : (
            <button className="secondary-button" onClick={() => { setAuthError(""); setShowAuth(true); }}>
              <LogIn size={14} /><span>Sign in</span>
            </button>
          )}
        </div>
      </header>

      <main className="dashboard-main">
        {activeTab === "worlds" && (
          <>
            <div className="dashboard-hero-row">
              <div>
                <p className="eyebrow">Spatial World-Building Studio</p>
                <h1>Worlds in progress</h1>
                <p className="subtitle">Map interconnected realms, factions, and character arcs on an infinite canvas.</p>
              </div>
            </div>

            {spotlightWorld && !loading && (
              <section className="bento-spotlight" aria-label="Continue building">
                <div className="spotlight-card">
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <span className="live-pill"><span className="live-dot" /> Active realm · {timeAgo(spotlightWorld.updatedAt)}</span>
                    <h2>{spotlightWorld.title}</h2>
                    <p>{spotlightWorld.description}</p>
                  </div>
                  <div className="spotlight-metrics">
                    <span className="metric-chip"><Layers size={12} /> {spotlightWorld.genre}</span>
                    <span className="metric-chip"><MapPin size={12} /> {spotlightWorld.canvas?.nodes?.length ?? 0} places</span>
                    <span className="metric-chip"><Link2 size={12} /> {spotlightWorld.canvas?.edges?.length ?? 0} links</span>
                  </div>
                  <div className="spotlight-actions">
                    <Link href={`/world/${spotlightWorld.id}`} className="primary-button">
                      Open spatial canvas <ArrowRight size={15} />
                    </Link>
                    <button className="secondary-button" onClick={() => setShowCreate(true)}>
                      <Plus size={14} /> New realm
                    </button>
                  </div>
                </div>

                <Link
                  href={`/world/${spotlightWorld.id}`}
                  className={`spotlight-stage ${colorArt[spotlightWorld.coverColor] || colorArt.cosmos}`}
                >
                  <WorldConstellation
                    nodes={spotlightWorld.canvas?.nodes}
                    edges={spotlightWorld.canvas?.edges}
                    showLabels
                  />
                </Link>
              </section>
            )}

            <section className="toolbar" aria-label="Project filters">
              <label className="search-field">
                <Search size={15} />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search worlds, genres..." />
              </label>

              <div className="filter-pills" role="group" aria-label="Filter by genre">
                {genres.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`filter-pill ${genre === item ? "active" : ""}`}
                    onClick={() => setGenre(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
                <label className="select-field">
                  <Clock3 size={14} />
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)} aria-label="Sort worlds">
                    <option value="recent">Recently edited</option>
                    <option value="title">Name (A–Z)</option>
                    <option value="places">Most places</option>
                  </select>
                </label>

                <div className="view-toggle" role="group" aria-label="View mode">
                  <button type="button" className={viewMode === "grid" ? "active" : ""} onClick={() => setViewMode("grid")} aria-label="Grid view">
                    <LayoutGrid size={14} />
                  </button>
                  <button type="button" className={viewMode === "list" ? "active" : ""} onClick={() => setViewMode("list")} aria-label="List view">
                    <List size={14} />
                  </button>
                </div>
              </div>
            </section>

            {loading ? (
              <div className="world-grid">{[1, 2, 3, 4].map((item) => <div key={item} className="world-card skeleton" />)}</div>
            ) : filtered.length ? (
              viewMode === "grid" ? (
                <div className="world-grid">
                  {filtered.map((world, index) => (
                    <article
                      className="world-card"
                      key={world.id}
                      style={{ animationDelay: `${index * 45}ms` }}
                      onMouseMove={trackSpotlight}
                    >
                      <Link href={`/world/${world.id}`} className={`cover-art ${colorArt[world.coverColor] || colorArt.cosmos}`}>
                        <WorldConstellation nodes={world.canvas?.nodes} edges={world.canvas?.edges} />
                        <span className="cover-index">0{index + 1}</span>
                        <span className="open-hint">Open studio ↗</span>
                      </Link>
                      <div className="card-info">
                        <div className="card-title-row">
                          <div>
                            <span className="genre-pill">{world.genre}</span>
                            <h2><Link href={`/world/${world.id}`}>{world.title}</Link></h2>
                          </div>
                          <button onClick={() => deleteWorld(world.id)} className="icon-button danger" title="Delete world">
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <p>{world.description}</p>
                        <footer>
                          <span><Clock3 size={12} /> {timeAgo(world.updatedAt)}</span>
                          <span>{world.canvas?.nodes?.length ?? 0} places · {world.canvas?.edges?.length ?? 0} links</span>
                        </footer>
                      </div>
                    </article>
                  ))}
                  <button className="new-world-card" onClick={() => setShowCreate(true)}>
                    <span><Plus size={22} /></span>
                    <strong>Start a new world</strong>
                    <small>Blank canvas or themed template</small>
                  </button>
                </div>
              ) : (
                <div className="world-list">
                  {filtered.map((world) => (
                    <article className="world-row" key={world.id}>
                      <Link href={`/world/${world.id}`} className={`world-row-thumb ${colorArt[world.coverColor] || colorArt.cosmos}`}>
                        <WorldConstellation nodes={world.canvas?.nodes} edges={world.canvas?.edges} />
                      </Link>
                      <div className="world-row-meta">
                        <span className="genre-pill">{world.genre} · {timeAgo(world.updatedAt)}</span>
                        <h3><Link href={`/world/${world.id}`}>{world.title}</Link></h3>
                        <p>{world.description}</p>
                      </div>
                      <div className="world-row-actions">
                        <span className="metric-chip">{world.canvas?.nodes?.length ?? 0} places</span>
                        <Link href={`/world/${world.id}`} className="secondary-button">Open <ArrowUpRight size={14} /></Link>
                        <button onClick={() => deleteWorld(world.id)} className="icon-button danger" title="Delete world">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : (
              <div className="empty-state">
                <Compass size={28} />
                <h2>No worlds found</h2>
                <p>Try another search or begin a new world.</p>
                <button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={16} /> New world</button>
              </div>
            )}
          </>
        )}

        {activeTab === "library" && (
          <>
            <div className="dashboard-hero-row">
              <div>
                <p className="eyebrow">Cross-World Index</p>
                <h1>Lore library</h1>
                <p className="subtitle">Browse every city, character, faction, and landmark across your worlds.</p>
              </div>
            </div>

            <section className="toolbar" aria-label="Library filters">
              <label className="search-field">
                <Search size={15} />
                <input value={libraryQuery} onChange={(e) => setLibraryQuery(e.target.value)} placeholder="Search entities, tags, or worlds..." />
              </label>

              <div className="filter-pills" role="group" aria-label="Filter by entity type">
                <button type="button" className={`filter-pill ${libraryType === "all" ? "active" : ""}`} onClick={() => setLibraryType("all")}>
                  All
                </button>
                {(Object.keys(entityMeta) as EntityType[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`filter-pill ${libraryType === key ? "active" : ""}`}
                    onClick={() => setLibraryType(key)}
                  >
                    {entityMeta[key].label}
                  </button>
                ))}
              </div>

              <span className="world-count">{allLoreEntries.length} {allLoreEntries.length === 1 ? "entry" : "entries"}</span>
            </section>

            {allLoreEntries.length ? (
              <div className="lore-library-grid">
                {allLoreEntries.map(({ worldId, worldTitle, node }) => {
                  const meta = entityMeta[node.data.type] || entityMeta.city;
                  return (
                    <article className="lore-entry-card" key={`${worldId}-${node.id}`} style={{ "--entry-color": meta.color } as React.CSSProperties}>
                      <div className="lore-entry-top">
                        <span className="lore-entry-type">{meta.label}{node.data.status ? ` · ${node.data.status}` : ""}</span>
                        <span className="lore-entry-world">{worldTitle}</span>
                      </div>
                      <h3>{node.data.label}</h3>
                      <span className="lore-entry-sub">{node.data.subtitle}</span>
                      {node.data.description && <p className="lore-entry-desc">{node.data.description}</p>}
                      {node.data.tags && node.data.tags.length > 0 && (
                        <div className="tag-chips">
                          {node.data.tags.slice(0, 4).map((tag) => <span key={tag} className="node-tag">{tag}</span>)}
                        </div>
                      )}
                      <div className="lore-entry-footer">
                        <span className="lore-entry-world">{node.data.ruler ? `Ruler: ${node.data.ruler}` : ""}</span>
                        <Link href={`/world/${worldId}`} className="secondary-button" style={{ height: 28, fontSize: 11 }}>
                          Open world <ArrowUpRight size={13} />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <Library size={28} />
                <h2>No matching lore entries</h2>
                <p>Add places or characters to any world canvas to see them indexed here.</p>
              </div>
            )}
          </>
        )}

        {activeTab === "settings" && (
          <>
            <div className="dashboard-hero-row">
              <div>
                <p className="eyebrow">Preferences</p>
                <h1>Studio settings</h1>
                <p className="subtitle">Customize your creator profile and default world-building options.</p>
              </div>
            </div>

            <form className="settings-panel" onSubmit={saveSettings}>
              <label>
                Creator display name
                <input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="Your name or pen name" />
              </label>
              <label>
                Default genre for new worlds
                <select value={defaultGenre} onChange={(e) => setDefaultGenre(e.target.value)}>
                  <option>Epic Fantasy</option>
                  <option>Science Fiction</option>
                  <option>Dark Fantasy</option>
                  <option>Urban Fantasy</option>
                  <option>Weird West</option>
                  <option>Other</option>
                </select>
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button type="submit" className="primary-button">Save preferences</button>
                {settingsSaved && <span className="settings-saved"><Check size={15} /> Preferences saved</span>}
              </div>
            </form>
          </>
        )}
      </main>

      <footer className="dashboard-footer">
        <span className="attribution-mark">Ravoori Rithin 2026</span>
      </footer>

      {showAuth && (
        <div className="modal-backdrop" onMouseDown={() => setShowAuth(false)}>
          <form className="create-modal" onSubmit={submitAuth} onMouseDown={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowAuth(false)}><X size={16} /></button>
            <span className="modal-icon"><LogIn size={18} /></span>
            <p className="eyebrow">Author Account</p>
            <h2>{authMode === "login" ? "Sign in to Storycanvas" : "Create your studio account"}</h2>
            <p>Sync your storyboards and worlds to {dbMode === "neon-postgres" ? "Vercel Neon Postgres" : "your studio workspace"}.</p>

            <div className="segmented-nav" style={{ display: "inline-flex", marginBottom: 14 }}>
              <button type="button" className={authMode === "login" ? "active" : ""} onClick={() => { setAuthMode("login"); setAuthError(""); }}>
                Sign in
              </button>
              <button type="button" className={authMode === "register" ? "active" : ""} onClick={() => { setAuthMode("register"); setAuthError(""); }}>
                Create account
              </button>
            </div>

            {authMode === "register" && (
              <label>
                Author name
                <input autoFocus value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="e.g. Alex Morgan" />
              </label>
            )}
            <label>
              Email
              <input type="email" required autoFocus={authMode === "login"} value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="author@example.com" />
            </label>
            <label>
              Password
              <input type="password" required minLength={6} value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="At least 6 characters" />
            </label>

            {authError && (
              <p style={{ color: "var(--accent-terracotta)", fontSize: 12, margin: "8px 0 0" }}>{authError}</p>
            )}

            <button className="primary-button full" disabled={authLoading}>
              {authLoading ? "Please wait…" : authMode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>
        </div>
      )}

      {showCreate && (
        <div className="modal-backdrop" onMouseDown={() => setShowCreate(false)}>
          <form className="create-modal" onSubmit={createWorld} onMouseDown={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowCreate(false)}><X size={16} /></button>
            <span className="modal-icon"><Sparkles size={19} /></span>
            <p className="eyebrow">New Realm</p>
            <h2>Create a world</h2>
            <p>Set the tone, cover palette, and starting structure for your canvas.</p>

            <label>
              World title
              <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. The Ember Kingdoms" />
            </label>
            <label>
              Genre
              <select value={newGenre} onChange={(e) => setNewGenre(e.target.value)}>
                <option>Epic Fantasy</option>
                <option>Science Fiction</option>
                <option>Dark Fantasy</option>
                <option>Urban Fantasy</option>
                <option>Weird West</option>
                <option>Other</option>
              </select>
            </label>
            <label>
              Premise (optional)
              <textarea rows={2} value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="A brief hook or setting summary..." />
            </label>
            <label>
              Cover theme
              <div className="color-swatches">
                {Object.entries(swatchColors).map(([key, gradient]) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={`Select ${key} cover`}
                    className={`color-swatch ${coverColor === key ? "active" : ""}`}
                    style={{ background: gradient }}
                    onClick={() => setCoverColor(key)}
                  />
                ))}
              </div>
            </label>
            <label>
              Starting canvas
              <select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                <option value="blank">Blank canvas</option>
                {worldTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>{tpl.name} ({tpl.nodes.length} places)</option>
                ))}
              </select>
            </label>

            <button className="primary-button full" disabled={creating || !title.trim()}>
              {creating ? "Creating world…" : "Create & open studio"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
