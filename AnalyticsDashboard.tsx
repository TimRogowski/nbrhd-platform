"use client";
import { useEffect, useState, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";

// Types
interface DailyData { date: string; sessions: number; users: number; pageviews: number; conversions: number; bounceRate: number; }
interface Channel { channel: string; sessions: number; users: number; conversions: number; conversionRate: number; bounceRate: number; avgSessionDuration: number; }
interface TopPage { pagePath: string; pageTitle: string; pageviews: number; uniquePageviews: number; avgTimeOnPage: number; bounceRate: number; exitRate: number; }
interface TopSource { source: string; medium: string; sessions: number; users: number; conversions: number; conversionRate: number; }
interface GA4Data {
  sessions: number; users: number; newUsers: number; pageviews: number;
  bounceRate: number; avgSessionDuration: number; conversions: number; conversionRate: number;
  sessionsDelta: number; usersDelta: number; conversionsDelta: number; bounceRateDelta: number;
  dailyData: DailyData[]; channels: Channel[]; topPages: TopPage[]; topSources: TopSource[];
  dateRange: { start: string; end: string }; propertyName?: string;
}

// Colours
const G = "#C9A84C";
const SUCCESS = "#10B981";
const MUTED = "#6B7280";
const DANGER = "#EF4444";
const CHANNEL_COLORS = ["#C9A84C", "#60A5FA", "#A78BFA", "#34D399", "#F87171", "#FB923C"];

// Helpers
const fmtN = (n: number) => new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const fmtPct = (n: number) => `${(n * 100).toFixed(1)}%`;
const fmtDuration = (s: number) => `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
const fmtDelta = (n: number, inverse = false) => {
  const good = inverse ? n < 0 : n > 0;
  return { color: good ? SUCCESS : n === 0 ? MUTED : DANGER, text: `${n > 0 ? "+" : ""}${n.toFixed(1)}%` };
};

function StatCard({ label, value, delta, deltaInverse = false, sub }: { label: string; value: string; delta?: number; deltaInverse?: boolean; sub?: string }) {
  const d = delta !== undefined ? fmtDelta(delta, deltaInverse) : null;
  return (
    <div className="p-5" style={{ borderRight: "1px solid rgba(201,168,76,0.08)" }}>
      <p className="text-xs tracking-wider uppercase mb-2" style={{ color: MUTED }}>{label}</p>
      <p className="text-2xl font-bold text-cream mb-1">{value}</p>
      {d && <p className="text-xs" style={{ color: d.color }}>{d.text} vs prev period</p>}
      {sub && <p className="text-xs" style={{ color: MUTED }}>{sub}</p>}
    </div>
  );
}

function RealtimePulse() {
  const [data, setData] = useState<{ activeUsers: number; topPages: Array<{ pagePath: string; activeUsers: number }> } | null>(null);

  useEffect(() => {
    const load = async () => {
      const res = await fetch("/api/analytics/realtime");
      const json = await res.json();
      setData(json.data);
    };
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="rounded-xl p-5" style={{ background: "#1a2640", border: "1px solid rgba(16,185,129,0.2)" }}>
      <div className="flex items-center gap-2 mb-4">
        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block" />
        <p className="text-xs font-bold tracking-wider uppercase" style={{ color: SUCCESS }}>Live Right Now</p>
      </div>
      <p className="text-4xl font-bold text-cream mb-1">{data?.activeUsers ?? "—"}</p>
      <p className="text-xs mb-4" style={{ color: MUTED }}>active users on site</p>
      <div className="space-y-1.5">
        {(data?.topPages ?? []).slice(0, 4).map((p) => (
          <div key={p.pagePath} className="flex items-center justify-between">
            <span className="text-xs truncate" style={{ color: "#E8E0D0", maxWidth: "70%" }}>{p.pagePath}</span>
            <span className="text-xs font-bold" style={{ color: G }}>{p.activeUsers}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsDashboard() {
  const [data, setData] = useState<GA4Data | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [isMock, setIsMock] = useState(false);
  const [activeMetric, setActiveMetric] = useState<"sessions" | "users" | "pageviews" | "conversions">("sessions");
  const [activeTab, setActiveTab] = useState<"channels" | "pages" | "sources">("channels");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics/overview?days=${days}`);
      const json = await res.json();
      setData(json.data);
      setIsMock(json.isMock);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [days]);

  useEffect(() => { load(); }, [load]);

  const metricOptions = [
    { key: "sessions", label: "Sessions" },
    { key: "users", label: "Users" },
    { key: "pageviews", label: "Pageviews" },
    { key: "conversions", label: "Conversions" },
  ] as const;

  // Prep chart data
  const chartData = (data?.dailyData ?? []).map((d) => ({
    date: d.date.slice(5),
    sessions: d.sessions,
    users: d.users,
    pageviews: d.pageviews,
    conversions: d.conversions,
    bounceRate: Math.round(d.bounceRate * 1000) / 10,
  }));

  // Channel pie data
  const pieData = (data?.channels ?? []).slice(0, 6).map((c, i) => ({
    name: c.channel,
    value: c.sessions,
    color: CHANNEL_COLORS[i],
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs tracking-widest uppercase mb-1" style={{ color: G }}>Analytics</p>
          <h2 className="text-2xl font-bold text-cream">
            {data?.propertyName ?? "Site Analytics"}
          </h2>
          {isMock && (
            <span className="text-xs px-2 py-0.5 rounded-full mt-1 inline-block"
              style={{ background: "rgba(245,158,11,0.15)", color: "#F59E0B" }}>
              Demo data — add GA4 keys to see live data
            </span>
          )}
        </div>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))}
          className="text-xs px-3 py-1.5 rounded-lg"
          style={{ background: "#1a2640", border: "1px solid rgba(201,168,76,0.15)", color: "#F5F0E8", fontFamily: "inherit" }}>
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      {/* Top metrics */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "#111827", border: "1px solid rgba(201,168,76,0.1)" }}>
        <div className="grid grid-cols-2 md:grid-cols-4" style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}>
          {loading ? (
            Array(4).fill(null).map((_, i) => (
              <div key={i} className="p-5 animate-pulse">
                <div className="h-3 w-20 bg-gray-800 rounded mb-3" />
                <div className="h-7 w-16 bg-gray-700 rounded mb-2" />
                <div className="h-3 w-14 bg-gray-800 rounded" />
              </div>
            ))
          ) : data ? (
            <>
              <StatCard label="Sessions" value={fmtN(data.sessions)} delta={data.sessionsDelta} />
              <StatCard label="Users" value={fmtN(data.users)} delta={data.usersDelta} sub={`${fmtN(data.newUsers)} new`} />
              <StatCard label="Conversions" value={fmtN(data.conversions)} delta={data.conversionsDelta} sub={fmtPct(data.conversionRate) + " rate"} />
              <StatCard label="Bounce Rate" value={fmtPct(data.bounceRate)} delta={data.bounceRateDelta} deltaInverse sub={fmtDuration(data.avgSessionDuration) + " avg"} />
            </>
          ) : null}
        </div>

        {/* Trend chart + metric selector */}
        <div className="p-5" style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}>
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs tracking-wider uppercase" style={{ color: MUTED }}>TREND</p>
            <div className="flex gap-1">
              {metricOptions.map((m) => (
                <button key={m.key} onClick={() => setActiveMetric(m.key)}
                  className="text-xs px-3 py-1 rounded-full transition-all"
                  style={{
                    background: activeMetric === m.key ? "rgba(201,168,76,0.15)" : "transparent",
                    border: `1px solid ${activeMetric === m.key ? G : "rgba(255,255,255,0.08)"}`,
                    color: activeMetric === m.key ? G : MUTED,
                    cursor: "pointer", fontFamily: "inherit",
                  }}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          {loading ? (
            <div className="h-48 bg-gray-800 rounded animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={G} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={G} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fill: MUTED, fontSize: 10 }} tickLine={false} axisLine={false} interval={Math.floor(chartData.length / 6)} />
                <YAxis tick={{ fill: MUTED, fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={fmtN} />
                <Tooltip
                  contentStyle={{ background: "#111827", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: G }}
                  formatter={(v: number) => [fmtN(v), activeMetric]}
                />
                <Area type="monotone" dataKey={activeMetric} stroke={G} strokeWidth={2} fill="url(#areaGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Tabs: Channels / Pages / Sources */}
        <div>
          <div className="flex gap-0" style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}>
            {(["channels", "pages", "sources"] as const).map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className="px-6 py-3 text-xs font-bold tracking-wider uppercase capitalize transition-colors"
                style={{
                  color: activeTab === tab ? G : MUTED,
                  borderBottom: activeTab === tab ? `2px solid ${G}` : "2px solid transparent",
                  background: "transparent", cursor: "pointer", fontFamily: "inherit",
                }}>
                {tab}
              </button>
            ))}
          </div>

          {/* Channels tab */}
          {activeTab === "channels" && (
            <div className="grid grid-cols-1 md:grid-cols-5">
              <div className="md:col-span-3 p-4">
                {loading ? (
                  <div className="space-y-2">
                    {Array(5).fill(null).map((_, i) => <div key={i} className="h-10 bg-gray-800 rounded animate-pulse" />)}
                  </div>
                ) : (
                  (data?.channels ?? []).map((c, i) => (
                    <div key={c.channel} className="flex items-center gap-3 py-2.5"
                      style={{ borderBottom: "1px solid rgba(201,168,76,0.04)" }}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: CHANNEL_COLORS[i] }} />
                      <span className="text-sm flex-1" style={{ color: "#E8E0D0" }}>{c.channel}</span>
                      <span className="text-sm text-right w-16 font-bold text-cream">{fmtN(c.sessions)}</span>
                      <span className="text-xs text-right w-12" style={{ color: SUCCESS }}>{fmtPct(c.conversionRate)}</span>
                      <span className="text-xs text-right w-14" style={{ color: MUTED }}>{fmtPct(c.bounceRate)} BR</span>
                    </div>
                  ))
                )}
              </div>
              <div className="md:col-span-2 p-4 flex items-center justify-center"
                style={{ borderLeft: "1px solid rgba(201,168,76,0.06)" }}>
                {!loading && pieData.length > 0 && (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                        dataKey="value" paddingAngle={3}>
                        {pieData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Legend wrapperStyle={{ fontSize: 10, color: MUTED }} />
                      <Tooltip contentStyle={{ background: "#111827", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 8, fontSize: 11 }}
                        formatter={(v: number) => [fmtN(v), "sessions"]} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {/* Pages tab */}
          {activeTab === "pages" && (
            <div>
              <div className="grid text-xs tracking-wider uppercase px-5 py-2.5"
                style={{ gridTemplateColumns: "3fr 80px 80px 80px 80px", color: MUTED, borderBottom: "1px solid rgba(201,168,76,0.04)" }}>
                <span>Page</span>
                <span className="text-right">Views</span>
                <span className="text-right">Uniq.</span>
                <span className="text-right">Avg Time</span>
                <span className="text-right">Bounce</span>
              </div>
              {loading ? (
                Array(6).fill(null).map((_, i) => (
                  <div key={i} className="flex gap-4 px-5 py-3 animate-pulse">
                    <div className="h-4 flex-1 bg-gray-800 rounded" />
                    <div className="h-4 w-16 bg-gray-800 rounded" />
                  </div>
                ))
              ) : (data?.topPages ?? []).map((p) => (
                <div key={p.pagePath} className="grid items-center px-5 py-2.5 hover:bg-white hover:bg-opacity-5 transition-colors"
                  style={{ gridTemplateColumns: "3fr 80px 80px 80px 80px", borderBottom: "1px solid rgba(201,168,76,0.04)" }}>
                  <div>
                    <p className="text-xs font-medium truncate" style={{ color: "#F5F0E8" }}>{p.pagePath}</p>
                    <p className="text-xs truncate" style={{ color: MUTED }}>{p.pageTitle}</p>
                  </div>
                  <span className="text-sm text-right font-bold text-cream">{fmtN(p.pageviews)}</span>
                  <span className="text-sm text-right" style={{ color: "#E8E0D0" }}>{fmtN(p.uniquePageviews)}</span>
                  <span className="text-sm text-right" style={{ color: "#E8E0D0" }}>{fmtDuration(p.avgTimeOnPage)}</span>
                  <span className="text-sm text-right" style={{ color: p.bounceRate < 0.35 ? SUCCESS : p.bounceRate > 0.55 ? DANGER : G }}>
                    {fmtPct(p.bounceRate)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Sources tab */}
          {activeTab === "sources" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
              <div style={{ borderRight: "1px solid rgba(201,168,76,0.06)" }}>
                {loading ? (
                  Array(5).fill(null).map((_, i) => <div key={i} className="h-12 mx-4 my-2 bg-gray-800 rounded animate-pulse" />)
                ) : (data?.topSources ?? []).map((s, i) => (
                  <div key={`${s.source}/${s.medium}`} className="flex items-center gap-3 px-5 py-3"
                    style={{ borderBottom: "1px solid rgba(201,168,76,0.04)" }}>
                    <span className="text-xs font-bold w-5 text-center" style={{ color: CHANNEL_COLORS[i % 6] }}>{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: "#F5F0E8" }}>{s.source}</p>
                      <p className="text-xs" style={{ color: MUTED }}>{s.medium}</p>
                    </div>
                    <span className="text-sm font-bold text-cream">{fmtN(s.sessions)}</span>
                    <span className="text-xs" style={{ color: SUCCESS }}>{fmtPct(s.conversionRate)}</span>
                  </div>
                ))}
              </div>

              {/* Sessions by source bar chart */}
              <div className="p-5">
                <p className="text-xs tracking-wider uppercase mb-3" style={{ color: MUTED }}>Sessions by Source</p>
                {!loading && (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart
                      data={(data?.topSources ?? []).slice(0, 6).map((s) => ({ name: s.source, sessions: s.sessions }))}
                      layout="vertical"
                      margin={{ top: 0, right: 8, left: 4, bottom: 0 }}>
                      <XAxis type="number" tick={{ fill: MUTED, fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={fmtN} />
                      <YAxis type="category" dataKey="name" tick={{ fill: MUTED, fontSize: 9 }} tickLine={false} axisLine={false} width={60} />
                      <Tooltip contentStyle={{ background: "#111827", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 8, fontSize: 11 }}
                        formatter={(v: number) => [fmtN(v), "sessions"]} />
                      <Bar dataKey="sessions" fill={G} radius={[0, 3, 3, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Realtime + bounce rate chart */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <RealtimePulse />
        <div className="md:col-span-2 rounded-2xl p-5" style={{ background: "#111827", border: "1px solid rgba(201,168,76,0.1)" }}>
          <p className="text-xs tracking-wider uppercase mb-4" style={{ color: MUTED }}>DAILY BOUNCE RATE TREND</p>
          {loading ? <div className="h-40 bg-gray-800 rounded animate-pulse" /> : (
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="bounceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#60A5FA" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#60A5FA" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fill: MUTED, fontSize: 10 }} tickLine={false} axisLine={false} interval={Math.floor(chartData.length / 5)} />
                <YAxis tick={{ fill: MUTED, fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} domain={[20, 80]} />
                <Tooltip contentStyle={{ background: "#111827", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: number) => [`${v}%`, "Bounce Rate"]} />
                <Area type="monotone" dataKey="bounceRate" stroke="#60A5FA" strokeWidth={2} fill="url(#bounceGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
