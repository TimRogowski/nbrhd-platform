"use client";
import { useEffect, useState, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type ContentType = "blog_post" | "landing_page" | "ad_copy" | "email" | "social";
type ContentStatus = "draft" | "review" | "published" | "archived";

interface ContentPiece {
  id: string;
  type: ContentType;
  title: string;
  slug: string | null;
  status: ContentStatus;
  target_keywords: string[] | null;
  word_count: number | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  meta_description: string | null;
  body: string | null;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const G = "#C9A84C";
const NAVY = "#0B1120";
const NAVY_MID = "#111827";
const NAVY_LIGHT = "#1a2640";
const MUTED = "#6B7280";
const SUCCESS = "#10B981";
const CREAM = "#F5F0E8";
const CREAM_DIM = "#E8E0D0";

const TYPE_CONFIG: Record<ContentType, { label: string; color: string; icon: string }> = {
  blog_post:    { label: "Blog Post",     color: G,         icon: "✍️" },
  landing_page: { label: "Landing Page",  color: "#60A5FA", icon: "🖥️" },
  ad_copy:      { label: "Ad Copy",       color: "#A78BFA", icon: "📣" },
  email:        { label: "Email",         color: "#34D399", icon: "✉️" },
  social:       { label: "Social",        color: "#FB923C", icon: "📱" },
};

const STATUS_CONFIG: Record<ContentStatus, { label: string; color: string; bg: string }> = {
  draft:     { label: "Draft",     color: MUTED,    bg: "rgba(107,114,128,0.12)" },
  review:    { label: "In Review", color: "#F59E0B", bg: "rgba(245,158,11,0.12)" },
  published: { label: "Published", color: SUCCESS,  bg: "rgba(16,185,129,0.12)" },
  archived:  { label: "Archived",  color: "#6B7280", bg: "rgba(107,114,128,0.08)" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const fmtWords = (n: number | null) => (n ? `${n.toLocaleString()} words` : "—");

const timeAgo = (s: string) => {
  const diff = (Date.now() - new Date(s).getTime()) / 1000;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function TypeBadge({ type }: { type: ContentType }) {
  const { label, color } = TYPE_CONFIG[type];
  return (
    <span className="text-xs font-bold tracking-wider px-2.5 py-1 rounded-full shrink-0"
      style={{ color, background: `${color}18` }}>
      {label}
    </span>
  );
}

function StatusPill({ status }: { status: ContentStatus }) {
  const { label, color, bg } = STATUS_CONFIG[status];
  return (
    <span className="text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 shrink-0"
      style={{ color, background: bg }}>
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color }} />
      {label}
    </span>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="p-5" style={{ borderRight: "1px solid rgba(201,168,76,0.08)" }}>
      <p className="text-xs tracking-widest uppercase mb-2" style={{ color: MUTED }}>{label}</p>
      <p className="text-2xl font-bold" style={{ color: CREAM }}>{value}</p>
      {sub && <p className="text-xs mt-1" style={{ color: MUTED }}>{sub}</p>}
    </div>
  );
}

// ─── Preview Drawer ───────────────────────────────────────────────────────────

function PreviewDrawer({
  piece,
  onClose,
  onStatusChange,
}: {
  piece: ContentPiece;
  onClose: () => void;
  onStatusChange: (id: string, status: ContentStatus) => void;
}) {
  const { label, color } = TYPE_CONFIG[piece.type];
  const nextStatuses: ContentStatus[] = ["draft", "review", "published", "archived"].filter(
    (s) => s !== piece.status
  ) as ContentStatus[];

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" style={{ background: "rgba(0,0,0,0.6)" }}
        onClick={onClose} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full z-50 flex flex-col overflow-hidden"
        style={{
          width: "min(560px, 90vw)",
          background: NAVY_MID,
          borderLeft: "1px solid rgba(201,168,76,0.15)",
          boxShadow: "-20px 0 60px rgba(0,0,0,0.4)",
        }}>

        {/* Gold top bar */}
        <div style={{ height: 4, background: color, flexShrink: 0 }} />

        {/* Header */}
        <div className="flex items-start justify-between p-6 gap-4"
          style={{ borderBottom: "1px solid rgba(201,168,76,0.08)", flexShrink: 0 }}>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <TypeBadge type={piece.type} />
              <StatusPill status={piece.status} />
            </div>
            <h2 className="text-lg font-bold leading-snug" style={{ color: CREAM }}>{piece.title}</h2>
          </div>
          <button onClick={onClose}
            className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full transition-colors hover:bg-white hover:bg-opacity-10"
            style={{ color: MUTED, cursor: "pointer", background: "transparent", border: "none", fontFamily: "inherit" }}>
            ✕
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Meta */}
          <div className="grid grid-cols-2 gap-4">
            {[
              ["Created", fmtDate(piece.created_at)],
              ["Updated", timeAgo(piece.updated_at)],
              ["Word count", fmtWords(piece.word_count)],
              ["Published", piece.published_at ? fmtDate(piece.published_at) : "Not yet"],
            ].map(([l, v]) => (
              <div key={l}>
                <p className="text-xs tracking-wider uppercase mb-1" style={{ color: MUTED }}>{l}</p>
                <p className="text-sm font-medium" style={{ color: CREAM_DIM }}>{v}</p>
              </div>
            ))}
          </div>

          {/* Slug */}
          {piece.slug && (
            <div>
              <p className="text-xs tracking-wider uppercase mb-2" style={{ color: MUTED }}>URL Slug</p>
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ background: NAVY_LIGHT, border: "1px solid rgba(201,168,76,0.1)" }}>
                <span className="text-xs" style={{ color: MUTED }}>/blog/</span>
                <span className="text-xs font-mono" style={{ color: G }}>{piece.slug}</span>
              </div>
            </div>
          )}

          {/* Meta description */}
          {piece.meta_description && (
            <div>
              <p className="text-xs tracking-wider uppercase mb-2" style={{ color: MUTED }}>Meta Description</p>
              <p className="text-sm leading-relaxed p-3 rounded-lg"
                style={{ color: CREAM_DIM, background: NAVY_LIGHT, border: "1px solid rgba(201,168,76,0.08)" }}>
                {piece.meta_description}
              </p>
              <p className="text-xs mt-1" style={{ color: piece.meta_description.length > 155 ? "#EF4444" : MUTED }}>
                {piece.meta_description.length}/155 characters
              </p>
            </div>
          )}

          {/* Keywords */}
          {piece.target_keywords && piece.target_keywords.length > 0 && (
            <div>
              <p className="text-xs tracking-wider uppercase mb-2" style={{ color: MUTED }}>Target Keywords</p>
              <div className="flex flex-wrap gap-2">
                {piece.target_keywords.map((kw) => (
                  <span key={kw} className="text-xs px-2.5 py-1 rounded-full"
                    style={{ background: "rgba(201,168,76,0.08)", color: G, border: "1px solid rgba(201,168,76,0.2)" }}>
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Body preview */}
          {piece.body && (
            <div>
              <p className="text-xs tracking-wider uppercase mb-2" style={{ color: MUTED }}>Content Preview</p>
              <div className="p-4 rounded-lg text-sm leading-relaxed whitespace-pre-wrap"
                style={{ background: NAVY_LIGHT, border: "1px solid rgba(201,168,76,0.08)", color: CREAM_DIM, maxHeight: 300, overflowY: "auto" }}>
                {piece.body}
              </div>
            </div>
          )}
        </div>

        {/* Footer — status actions */}
        <div className="p-6 space-y-3" style={{ borderTop: "1px solid rgba(201,168,76,0.08)", flexShrink: 0 }}>
          <p className="text-xs tracking-wider uppercase mb-3" style={{ color: MUTED }}>Change Status</p>
          <div className="flex flex-wrap gap-2">
            {nextStatuses.map((s) => {
              const cfg = STATUS_CONFIG[s];
              return (
                <button key={s} onClick={() => onStatusChange(piece.id, s)}
                  className="text-xs font-bold px-4 py-2 rounded-lg transition-all hover:opacity-80"
                  style={{
                    background: cfg.bg, color: cfg.color,
                    border: `1px solid ${cfg.color}40`,
                    cursor: "pointer", fontFamily: "inherit",
                  }}>
                  Mark as {cfg.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function ContentDashboard() {
  const [pieces, setPieces] = useState<ContentPiece[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMock, setIsMock] = useState(false);
  const [typeFilter, setTypeFilter] = useState<ContentType | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ContentStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ContentPiece | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (typeFilter !== "all") params.set("type", typeFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);

    try {
      const res = await fetch(`/api/content?${params}`);
      const json = await res.json();
      setPieces(json.pieces ?? []);
      setIsMock(json.isMock);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [typeFilter, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleStatusChange = async (id: string, status: ContentStatus) => {
    // Optimistic update
    setPieces((prev) => prev.map((p) => p.id === id ? { ...p, status } : p));
    if (selected?.id === id) setSelected((prev) => prev ? { ...prev, status } : null);

    try {
      await fetch(`/api/content/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
    } catch { load(); }
  };

  // Client-side search filter
  const filtered = pieces.filter((p) =>
    !search || p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.target_keywords?.some((k) => k.toLowerCase().includes(search.toLowerCase()))
  );

  // Stats
  const stats = {
    total: pieces.length,
    published: pieces.filter((p) => p.status === "published").length,
    review: pieces.filter((p) => p.status === "review").length,
    totalWords: pieces.reduce((s, p) => s + (p.word_count ?? 0), 0),
  };

  const typeOptions: Array<{ key: ContentType | "all"; label: string }> = [
    { key: "all", label: "All Types" },
    { key: "blog_post", label: "Blog Posts" },
    { key: "landing_page", label: "Landing Pages" },
    { key: "ad_copy", label: "Ad Copy" },
    { key: "email", label: "Emails" },
    { key: "social", label: "Social" },
  ];

  const statusOptions: Array<{ key: ContentStatus | "all"; label: string }> = [
    { key: "all", label: "All Statuses" },
    { key: "published", label: "Published" },
    { key: "review", label: "In Review" },
    { key: "draft", label: "Draft" },
    { key: "archived", label: "Archived" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs tracking-widest uppercase mb-1" style={{ color: G }}>Content</p>
          <h2 className="text-2xl font-bold" style={{ color: CREAM }}>Content Library</h2>
          {isMock && (
            <span className="text-xs px-2 py-0.5 rounded-full mt-1 inline-block"
              style={{ background: "rgba(245,158,11,0.15)", color: "#F59E0B" }}>
              Demo data — connect Supabase to see real content
            </span>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="rounded-2xl overflow-hidden"
        style={{ background: NAVY_MID, border: "1px solid rgba(201,168,76,0.1)" }}>
        <div className="grid grid-cols-2 md:grid-cols-4"
          style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}>
          <StatCard label="Total Pieces" value={stats.total} />
          <StatCard label="Published" value={stats.published}
            sub={`${stats.total > 0 ? Math.round((stats.published / stats.total) * 100) : 0}% of library`} />
          <StatCard label="Awaiting Review" value={stats.review} sub="needs approval" />
          <StatCard label="Total Words" value={stats.totalWords.toLocaleString()} sub="across all content" />
        </div>

        {/* Filters row */}
        <div className="flex items-center gap-3 px-5 py-4 flex-wrap"
          style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}>

          {/* Search */}
          <div className="relative flex-1 min-w-48">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: MUTED }}>🔍</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles or keywords…"
              className="w-full text-xs pl-8 pr-3 py-2 rounded-lg"
              style={{
                background: NAVY_LIGHT, border: "1px solid rgba(201,168,76,0.15)",
                color: CREAM, fontFamily: "inherit", outline: "none",
              }}
            />
          </div>

          {/* Type filter */}
          <select value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ContentType | "all")}
            className="text-xs px-3 py-2 rounded-lg"
            style={{ background: NAVY_LIGHT, border: "1px solid rgba(201,168,76,0.15)", color: CREAM, fontFamily: "inherit", cursor: "pointer" }}>
            {typeOptions.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>

          {/* Status filter */}
          <select value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ContentStatus | "all")}
            className="text-xs px-3 py-2 rounded-lg"
            style={{ background: NAVY_LIGHT, border: "1px solid rgba(201,168,76,0.15)", color: CREAM, fontFamily: "inherit", cursor: "pointer" }}>
            {statusOptions.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>

          <span className="text-xs ml-auto" style={{ color: MUTED }}>
            {filtered.length} {filtered.length === 1 ? "piece" : "pieces"}
          </span>
        </div>

        {/* Column headers */}
        <div className="hidden md:grid text-xs tracking-wider uppercase px-5 py-3"
          style={{
            gridTemplateColumns: "2fr 120px 110px 110px 90px 80px",
            color: MUTED,
            borderBottom: "1px solid rgba(201,168,76,0.06)",
          }}>
          <span>Title</span>
          <span>Type</span>
          <span>Status</span>
          <span>Words</span>
          <span className="text-right">Updated</span>
          <span className="text-right">Actions</span>
        </div>

        {/* Rows */}
        {loading ? (
          Array(6).fill(null).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4 animate-pulse"
              style={{ borderBottom: "1px solid rgba(201,168,76,0.04)" }}>
              <div className="flex-1 h-4 bg-gray-800 rounded" />
              <div className="h-6 w-20 bg-gray-800 rounded-full" />
              <div className="h-6 w-20 bg-gray-800 rounded-full" />
              <div className="h-4 w-16 bg-gray-800 rounded" />
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-sm" style={{ color: MUTED }}>No content matches your filters.</p>
          </div>
        ) : (
          filtered.map((piece) => (
            <div key={piece.id}
              className="grid items-center px-5 py-3.5 cursor-pointer hover:bg-white hover:bg-opacity-5 transition-colors"
              style={{
                gridTemplateColumns: "2fr 120px 110px 110px 90px 80px",
                borderBottom: "1px solid rgba(201,168,76,0.04)",
              }}
              onClick={() => setSelected(piece)}>

              {/* Title + keywords */}
              <div className="min-w-0 pr-4">
                <p className="text-sm font-medium truncate" style={{ color: CREAM }}>{piece.title}</p>
                {piece.target_keywords && piece.target_keywords.length > 0 && (
                  <p className="text-xs truncate mt-0.5" style={{ color: MUTED }}>
                    {piece.target_keywords.slice(0, 2).join(" · ")}
                    {piece.target_keywords.length > 2 && ` +${piece.target_keywords.length - 2}`}
                  </p>
                )}
              </div>

              {/* Type */}
              <TypeBadge type={piece.type} />

              {/* Status */}
              <StatusPill status={piece.status} />

              {/* Words */}
              <span className="text-sm" style={{ color: CREAM_DIM }}>{fmtWords(piece.word_count)}</span>

              {/* Updated */}
              <span className="text-xs text-right" style={{ color: MUTED }}>{timeAgo(piece.updated_at)}</span>

              {/* View arrow */}
              <span className="text-right" style={{ color: MUTED }}>→</span>
            </div>
          ))
        )}
      </div>

      {/* Type breakdown cards */}
      {!loading && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {(Object.keys(TYPE_CONFIG) as ContentType[]).map((type) => {
            const cfg = TYPE_CONFIG[type];
            const count = pieces.filter((p) => p.type === type).length;
            const pubCount = pieces.filter((p) => p.type === type && p.status === "published").length;
            return (
              <button key={type}
                onClick={() => setTypeFilter(typeFilter === type ? "all" : type)}
                className="p-4 rounded-xl text-left transition-all hover:opacity-90"
                style={{
                  background: typeFilter === type ? `${cfg.color}12` : NAVY_MID,
                  border: `1px solid ${typeFilter === type ? cfg.color + "40" : "rgba(201,168,76,0.08)"}`,
                  cursor: "pointer", fontFamily: "inherit",
                }}>
                <p className="text-lg mb-1">{cfg.icon}</p>
                <p className="text-xs font-bold mb-2" style={{ color: cfg.color }}>{cfg.label}</p>
                <p className="text-xl font-bold" style={{ color: CREAM }}>{count}</p>
                <p className="text-xs" style={{ color: MUTED }}>{pubCount} published</p>
              </button>
            );
          })}
        </div>
      )}

      {/* Preview drawer */}
      {selected && (
        <PreviewDrawer
          piece={selected}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
