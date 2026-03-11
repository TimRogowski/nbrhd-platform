"use client";
import { useEffect, useState, useCallback } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Legend,
} from "recharts";

// ─── Types (mirrored from lib for client use) ─────────────────────────────────
interface DailyStats {
  date: string; impressions: number; clicks: number; spend: number;
  conversions: number; conversionValue: number; ctr: number; cpc: number; cpa: number; roas: number;
}
interface CampaignSummary {
  id: string; platform: string; accountId: string; accountName: string; name: string;
  status: string; objective: string; budget: number; currencyCode: string;
  impressions: number; clicks: number; spend: number; conversions: number;
  conversionValue: number; ctr: number; cpc: number; cpa: number; roas: number;
  dailyStats: DailyStats[];
}
interface AdRecommendation {
  campaignId: string; campaignName: string; platform: string; type: string;
  priority: string; reasoning: string; estimatedImpact: string;
}
interface Totals {
  impressions: number; clicks: number; spend: number; conversions: number;
  conversionValue: number; ctr: number; cpc: number; cpa: number; roas: number;
}
interface AdsSummaryResponse {
  summary: { dateRange: { start: string; end: string }; accounts: { platform: string; campaigns: CampaignSummary[]; currencyCode: string }[]; totals: Totals; byPlatform: { google: Totals | null; meta: Totals | null }; lastUpdated: string };
  recommendations: AdRecommendation[];
  isMock: boolean;
  error?: string;
}

// ─── Colours ──────────────────────────────────────────────────────────────────
const G = "#C9A84C"; // gold
const GOOGLE_C = "#60A5FA";
const META_C = "#A78BFA";
const SUCCESS = "#10B981";
const WARN = "#F59E0B";
const DANGER = "#EF4444";
const MUTED = "#6B7280";

const PRIORITY_COLORS: Record<string, string> = { high: DANGER, medium: WARN, low: SUCCESS };
const TYPE_LABELS: Record<string, string> = {
  pause: "Pause", scale: "Scale Up", budget_increase: "Increase Budget",
  budget_decrease: "Reduce Budget", copy_test: "A/B Test Copy", audience_expand: "Expand Audience",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n: number, currency = "GBP") =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
const fmtN = (n: number) => new Intl.NumberFormat("en-GB", { notation: "compact" }).format(n);
const fmtPct = (n: number) => `${(n * 100).toFixed(2)}%`;

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color = G }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="p-5" style={{ borderRight: "1px solid rgba(201,168,76,0.08)" }}>
      <p className="text-xs tracking-wider uppercase mb-2" style={{ color: MUTED }}>{label}</p>
      <p className="text-2xl font-bold mb-1" style={{ color: "#F5F0E8" }}>{value}</p>
      {sub && <p className="text-xs" style={{ color }}>{sub}</p>}
    </div>
  );
}

function PlatformPill({ platform }: { platform: string }) {
  const c = platform === "google" ? GOOGLE_C : META_C;
  const label = platform === "google" ? "Google" : "Meta";
  return (
    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full" style={{ color: c, background: `${c}18` }}>
      {label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { enabled: SUCCESS, paused: WARN, removed: DANGER, unknown: MUTED };
  const c = colors[status] ?? MUTED;
  return (
    <span className="flex items-center gap-1 text-xs" style={{ color: c }}>
      <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: c }} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function SpendChart({ campaigns }: { campaigns: CampaignSummary[] }) {
  // Merge daily stats across all campaigns into one series
  const dateMap = new Map<string, { spend: number; roas: number; count: number }>();

  for (const c of campaigns) {
    for (const d of c.dailyStats) {
      const existing = dateMap.get(d.date) ?? { spend: 0, roas: 0, count: 0 };
      dateMap.set(d.date, {
        spend: existing.spend + d.spend,
        roas: existing.roas + d.roas,
        count: existing.count + 1,
      });
    }
  }

  const data = Array.from(dateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({
      date: date.slice(5), // MM-DD
      spend: Math.round(v.spend),
      roas: Math.round((v.roas / Math.max(v.count, 1)) * 10) / 10,
    }));

  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data} margin={{ top: 4, right: 16, left: -16, bottom: 0 }}>
        <XAxis dataKey="date" tick={{ fill: MUTED, fontSize: 10 }} tickLine={false} axisLine={false} interval={6} />
        <YAxis tick={{ fill: MUTED, fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v) => `£${v}`} />
        <Tooltip
          contentStyle={{ background: "#111827", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: G }}
          formatter={(v: number, name: string) => [name === "spend" ? `£${v}` : `${v}×`, name === "spend" ? "Spend" : "ROAS"]}
        />
        <Line type="monotone" dataKey="spend" stroke={G} strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="roas" stroke={GOOGLE_C} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function PlatformCompare({ byPlatform }: { byPlatform: { google: Totals | null; meta: Totals | null } }) {
  const data = [
    { metric: "Spend", google: byPlatform.google?.spend ?? 0, meta: byPlatform.meta?.spend ?? 0 },
    { metric: "Conv.", google: byPlatform.google?.conversions ?? 0, meta: byPlatform.meta?.conversions ?? 0 },
    { metric: "ROAS", google: byPlatform.google?.roas ?? 0, meta: byPlatform.meta?.roas ?? 0 },
  ];

  return (
    <ResponsiveContainer width="100%" height={120}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: -24, bottom: 0 }} barGap={4}>
        <XAxis dataKey="metric" tick={{ fill: MUTED, fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fill: MUTED, fontSize: 10 }} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ background: "#111827", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: G }}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: MUTED }} />
        <Bar dataKey="google" fill={GOOGLE_C} radius={[3, 3, 0, 0]} name="Google" />
        <Bar dataKey="meta" fill={META_C} radius={[3, 3, 0, 0]} name="Meta" />
      </BarChart>
    </ResponsiveContainer>
  );
}

function RecommendationCard({ rec }: { rec: AdRecommendation }) {
  const pColor = PRIORITY_COLORS[rec.priority] ?? MUTED;
  return (
    <div className="p-4 rounded-xl mb-3" style={{ background: "#1a2640", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div className="flex items-start gap-3 mb-2">
        <span className="text-xs font-bold px-2 py-0.5 rounded-full shrink-0 mt-0.5" style={{ color: pColor, background: `${pColor}18` }}>
          {rec.priority.toUpperCase()}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <PlatformPill platform={rec.platform} />
            <span className="text-xs text-gray-500">{TYPE_LABELS[rec.type] ?? rec.type}</span>
          </div>
          <p className="text-sm font-semibold text-cream truncate" style={{ color: "#F5F0E8" }}>{rec.campaignName}</p>
        </div>
      </div>
      <p className="text-xs text-gray-400 leading-relaxed mb-2">{rec.reasoning}</p>
      <p className="text-xs" style={{ color: G }}>→ {rec.estimatedImpact}</p>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export function AdsDashboard() {
  const [data, setData] = useState<AdsSummaryResponse | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string>("");
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [activePlatform, setActivePlatform] = useState<"all" | "google" | "meta">("all");
  const [selectedCampaign, setSelectedCampaign] = useState<CampaignSummary | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ads/summary?days=${days}`);
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, [days]);

  useEffect(() => { load(); }, [load]);

  const runAiAnalysis = async () => {
    if (!data) return;
    setAiLoading(true);
    setAiAnalysis("");
    try {
      const res = await fetch("/api/ads/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days }),
      });
      const json = await res.json();
      setAiAnalysis(json.aiAnalysis ?? "");
    } catch { setAiAnalysis("Error fetching AI analysis."); }
    setAiLoading(false);
  };

  const campaigns = data?.summary.accounts
    .flatMap((a) => a.campaigns)
    .filter((c) => activePlatform === "all" || c.platform === activePlatform)
    .sort((a, b) => b.spend - a.spend) ?? [];

  const totals = data?.summary.totals;

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs tracking-widest uppercase mb-1" style={{ color: G }}>Paid Ads</p>
          <h2 className="text-2xl font-bold text-cream">Campaign Performance</h2>
          {data?.isMock && (
            <span className="text-xs px-2 py-0.5 rounded-full mt-1 inline-block" style={{ background: "rgba(245,158,11,0.15)", color: WARN }}>
              Demo data — add API keys to see live data
            </span>
          )}
        </div>
        <div className="flex gap-3 items-center flex-wrap">
          {/* Platform filter */}
          <div className="flex rounded-lg overflow-hidden" style={{ border: "1px solid rgba(201,168,76,0.15)" }}>
            {(["all", "google", "meta"] as const).map((p) => (
              <button key={p} onClick={() => setActivePlatform(p)}
                className="px-3 py-1.5 text-xs capitalize transition-colors"
                style={{
                  background: activePlatform === p ? "rgba(201,168,76,0.15)" : "transparent",
                  color: activePlatform === p ? G : MUTED,
                  cursor: "pointer", fontFamily: "inherit", border: "none",
                }}>
                {p === "all" ? "All" : p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
          {/* Days filter */}
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}
            className="text-xs px-3 py-1.5 rounded-lg"
            style={{ background: "#1a2640", border: "1px solid rgba(201,168,76,0.15)", color: "#F5F0E8", fontFamily: "inherit" }}>
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button onClick={runAiAnalysis} disabled={aiLoading || !data}
            className="px-4 py-1.5 rounded-lg text-xs font-bold transition-opacity"
            style={{ background: G, color: "#0B1120", cursor: "pointer", fontFamily: "inherit", opacity: aiLoading ? 0.6 : 1 }}>
            {aiLoading ? "Analysing…" : "✦ AI Analysis"}
          </button>
        </div>
      </div>

      {/* Top metrics */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "#111827", border: "1px solid rgba(201,168,76,0.1)" }}>
        <div className="grid grid-cols-2 md:grid-cols-5" style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}>
          {loading ? (
            Array(5).fill(null).map((_, i) => (
              <div key={i} className="p-5 animate-pulse">
                <div className="h-3 w-20 bg-gray-800 rounded mb-3" />
                <div className="h-7 w-16 bg-gray-700 rounded mb-2" />
                <div className="h-3 w-12 bg-gray-800 rounded" />
              </div>
            ))
          ) : totals ? (
            <>
              <StatCard label="Total Spend" value={fmt(totals.spend)} sub={`${campaigns.length} campaigns`} />
              <StatCard label="ROAS" value={`${totals.roas.toFixed(2)}×`} sub="Return on ad spend" color={SUCCESS} />
              <StatCard label="Conversions" value={fmtN(totals.conversions)} sub={`£${totals.cpa.toFixed(2)} CPA`} />
              <StatCard label="Clicks" value={fmtN(totals.clicks)} sub={fmtPct(totals.ctr) + " CTR"} />
              <StatCard label="Revenue" value={fmt(totals.conversionValue)} sub={`from ${fmt(totals.spend)} spend`} color={SUCCESS} />
            </>
          ) : null}
        </div>

        {/* Charts row */}
        {!loading && data && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-0" style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}>
            <div className="p-5 md:col-span-2" style={{ borderRight: "1px solid rgba(201,168,76,0.08)" }}>
              <p className="text-xs text-gray-500 mb-3 tracking-wider">SPEND & ROAS TREND</p>
              <SpendChart campaigns={campaigns} />
            </div>
            <div className="p-5">
              <p className="text-xs text-gray-500 mb-3 tracking-wider">GOOGLE vs META</p>
              <PlatformCompare byPlatform={data.summary.byPlatform} />
            </div>
          </div>
        )}

        {/* Campaign table */}
        <div>
          <div className="grid text-xs tracking-wider uppercase px-5 py-3"
            style={{ gridTemplateColumns: "2fr 80px 100px 80px 80px 80px 80px 80px", color: MUTED, borderBottom: "1px solid rgba(201,168,76,0.06)" }}>
            <span>Campaign</span>
            <span>Platform</span>
            <span>Status</span>
            <span className="text-right">Spend</span>
            <span className="text-right">ROAS</span>
            <span className="text-right">CTR</span>
            <span className="text-right">CPA</span>
            <span className="text-right">Conv.</span>
          </div>
          {loading ? (
            Array(5).fill(null).map((_, i) => (
              <div key={i} className="flex gap-4 px-5 py-4 animate-pulse" style={{ borderBottom: "1px solid rgba(201,168,76,0.04)" }}>
                <div className="h-4 flex-1 bg-gray-800 rounded" />
                <div className="h-4 w-16 bg-gray-800 rounded" />
                <div className="h-4 w-20 bg-gray-800 rounded" />
              </div>
            ))
          ) : campaigns.map((c) => (
            <div key={c.id}
              className="grid items-center px-5 py-3 cursor-pointer transition-colors hover:bg-white hover:bg-opacity-5"
              style={{ gridTemplateColumns: "2fr 80px 100px 80px 80px 80px 80px 80px", borderBottom: "1px solid rgba(201,168,76,0.04)" }}
              onClick={() => setSelectedCampaign(selectedCampaign?.id === c.id ? null : c)}>
              <span className="text-sm truncate pr-2" style={{ color: "#E8E0D0" }}>{c.name}</span>
              <PlatformPill platform={c.platform} />
              <StatusBadge status={c.status} />
              <span className="text-sm text-right" style={{ color: "#F5F0E8" }}>{fmt(c.spend, c.currencyCode)}</span>
              <span className="text-sm text-right font-bold" style={{ color: c.roas >= 4 ? SUCCESS : c.roas >= 2 ? G : DANGER }}>{c.roas.toFixed(1)}×</span>
              <span className="text-sm text-right" style={{ color: "#E8E0D0" }}>{fmtPct(c.ctr)}</span>
              <span className="text-sm text-right" style={{ color: "#E8E0D0" }}>{fmt(c.cpa, c.currencyCode)}</span>
              <span className="text-sm text-right" style={{ color: "#E8E0D0" }}>{c.conversions}</span>
            </div>
          ))}
        </div>

        {/* Expanded campaign detail */}
        {selectedCampaign && (
          <div className="p-5 m-4 rounded-xl" style={{ background: "#0B1120", border: "1px solid rgba(201,168,76,0.15)" }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <PlatformPill platform={selectedCampaign.platform} />
                  <StatusBadge status={selectedCampaign.status} />
                </div>
                <h3 className="font-bold text-cream">{selectedCampaign.name}</h3>
              </div>
              <button onClick={() => setSelectedCampaign(null)} style={{ color: MUTED, background: "none", border: "none", cursor: "pointer", fontSize: 20 }}>×</button>
            </div>
            <div className="grid grid-cols-4 gap-4 mb-4">
              {[
                { label: "Daily Budget", value: fmt(selectedCampaign.budget, selectedCampaign.currencyCode) },
                { label: "Impressions", value: fmtN(selectedCampaign.impressions) },
                { label: "CPC", value: fmt(selectedCampaign.cpc, selectedCampaign.currencyCode) },
                { label: "Conv. Value", value: fmt(selectedCampaign.conversionValue, selectedCampaign.currencyCode) },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-gray-500 mb-1">{label}</p>
                  <p className="text-lg font-bold text-cream">{value}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mb-2 tracking-wider">DAILY PERFORMANCE</p>
            <ResponsiveContainer width="100%" height={120}>
              <LineChart data={selectedCampaign.dailyStats.map((d) => ({ ...d, date: d.date.slice(5) }))} margin={{ top: 0, right: 8, left: -20, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fill: MUTED, fontSize: 9 }} tickLine={false} axisLine={false} interval={6} />
                <YAxis tick={{ fill: MUTED, fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={(v) => `£${v}`} />
                <Tooltip contentStyle={{ background: "#111827", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 8, fontSize: 11 }} />
                <Line type="monotone" dataKey="spend" stroke={G} strokeWidth={1.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Bottom row: recommendations + AI analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Rule-based recommendations */}
        <div className="rounded-2xl p-5" style={{ background: "#111827", border: "1px solid rgba(201,168,76,0.1)" }}>
          <p className="text-xs tracking-widest uppercase mb-4" style={{ color: G }}>Agent Recommendations</p>
          {loading ? (
            Array(3).fill(null).map((_, i) => <div key={i} className="h-24 bg-gray-800 rounded-xl mb-3 animate-pulse" />)
          ) : (data?.recommendations ?? []).length === 0 ? (
            <p className="text-sm text-gray-500">No recommendations — all campaigns look healthy.</p>
          ) : (
            (data?.recommendations ?? []).map((r) => <RecommendationCard key={`${r.campaignId}-${r.type}`} rec={r} />)
          )}
        </div>

        {/* AI deep analysis */}
        <div className="rounded-2xl p-5" style={{ background: "#111827", border: "1px solid rgba(201,168,76,0.1)" }}>
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs tracking-widest uppercase" style={{ color: G }}>AI Deep Analysis</p>
            {!aiAnalysis && !aiLoading && (
              <button onClick={runAiAnalysis} className="text-xs px-3 py-1 rounded-full transition-colors"
                style={{ border: `1px solid ${G}`, color: G, background: "transparent", cursor: "pointer", fontFamily: "inherit" }}>
                Run Analysis →
              </button>
            )}
          </div>
          {aiLoading ? (
            <div className="space-y-2">
              {Array(4).fill(null).map((_, i) => <div key={i} className="h-4 bg-gray-800 rounded animate-pulse" style={{ width: `${70 + i * 5}%` }} />)}
            </div>
          ) : aiAnalysis ? (
            <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap" style={{ fontFamily: "Georgia, serif" }}>
              {aiAnalysis}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <p className="text-4xl mb-3">✦</p>
              <p className="text-sm text-gray-500">Click "Run Analysis" to get Claude's assessment of your campaigns.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
