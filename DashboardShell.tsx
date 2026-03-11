"use client";
import { useEffect, useState } from "react";

type TaskStatus = "running" | "complete" | "queued" | "failed";
type AgentType = "SEO" | "Ads" | "Website";

interface Task {
  id: string;
  agent: AgentType;
  title: string;
  description?: string;
  status: TaskStatus;
  progress: number;
  createdAt: string;
  result?: string;
}

interface Metric {
  id: string;
  label: string;
  value: string;
  delta: string;
  up: boolean;
}

const AGENT_COLORS: Record<AgentType, string> = {
  SEO: "#C9A84C",
  Ads: "#60A5FA",
  Website: "#A78BFA",
};

const STATUS_COLORS: Record<TaskStatus, string> = {
  running: "#C9A84C",
  complete: "#10B981",
  queued: "#6B7280",
  failed: "#EF4444",
};

function MetricCard({ metric }: { metric: Metric }) {
  return (
    <div
      className="p-6"
      style={{ borderRight: "1px solid rgba(201,168,76,0.08)" }}
    >
      <p className="text-xs tracking-widest uppercase text-gray-500 mb-2">{metric.label}</p>
      <p className="text-3xl font-bold text-cream mb-1">{metric.value}</p>
      <p className="text-xs" style={{ color: metric.up ? "#10B981" : "#EF4444" }}>
        {metric.delta} vs last month
      </p>
    </div>
  );
}

function ProgressBar({ progress, status }: { progress: number; status: TaskStatus }) {
  return (
    <div className="w-20 h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${progress}%`, background: STATUS_COLORS[status] }}
      />
    </div>
  );
}

function TaskRow({ task }: { task: Task }) {
  const [expanded, setExpanded] = useState(false);
  const color = AGENT_COLORS[task.agent];
  const statusColor = STATUS_COLORS[task.status];

  return (
    <>
      <div
        className="flex items-center gap-4 px-6 py-3.5 cursor-pointer hover:bg-white hover:bg-opacity-5 transition-colors"
        style={{ borderBottom: "1px solid rgba(201,168,76,0.05)" }}
        onClick={() => task.description && setExpanded(!expanded)}
      >
        {/* Agent badge */}
        <span
          className="text-xs font-bold tracking-wider px-3 py-1 rounded-full shrink-0"
          style={{ color, background: `${color}18` }}
        >
          {task.agent}
        </span>

        {/* Title */}
        <span className="text-sm text-cream-dim flex-1 truncate" style={{ color: "#E8E0D0" }}>
          {task.title}
        </span>

        {/* Progress */}
        <ProgressBar progress={task.progress} status={task.status} />

        {/* Status */}
        <span className="text-xs flex items-center gap-1.5 w-20 shrink-0" style={{ color: statusColor }}>
          <span
            className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
            style={{ background: statusColor }}
          />
          {task.status.charAt(0).toUpperCase() + task.status.slice(1)}
        </span>

        {/* Time */}
        <span className="text-xs text-gray-600 w-16 text-right shrink-0">
          {new Date(task.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>

      {/* Expanded result */}
      {expanded && task.result && (
        <div
          className="px-6 py-3 text-xs text-gray-400 leading-relaxed"
          style={{ background: "rgba(201,168,76,0.04)", borderBottom: "1px solid rgba(201,168,76,0.05)" }}
        >
          <span style={{ color: "#C9A84C" }}>Result: </span>
          {task.result}
        </div>
      )}
    </>
  );
}

export function DashboardShell() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [tasksRes, metricsRes] = await Promise.all([
        fetch("/api/tasks"),
        fetch("/api/metrics"),
      ]);
      const tasksData = await tasksRes.json();
      const metricsData = await metricsRes.json();
      setTasks(tasksData.tasks);
      setMetrics(metricsData.metrics.slice(0, 4));
      setLoading(false);
    };
    load();

    // Poll tasks every 5s for live updates
    const interval = setInterval(async () => {
      const res = await fetch("/api/tasks");
      const data = await res.json();
      setTasks(data.tasks);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const filtered = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);
  const running = tasks.filter((t) => t.status === "running").length;

  return (
    <div className="max-w-7xl mx-auto px-8 py-12">
      {/* Header */}
      <div className="flex items-end justify-between mb-8">
        <div>
          <p className="text-xs tracking-widest uppercase mb-2" style={{ color: "#C9A84C" }}>Dashboard</p>
          <h1 className="text-4xl font-bold text-cream">Agent Control Centre</h1>
        </div>
        <div className="flex items-center gap-2 text-sm" style={{ color: "#10B981" }}>
          <span className="inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          {running} agent{running !== 1 ? "s" : ""} active
        </div>
      </div>

      {/* Dashboard card */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "#111827", border: "1px solid rgba(201,168,76,0.1)" }}
      >
        {/* Metrics row */}
        <div
          className="grid grid-cols-2 md:grid-cols-4"
          style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}
        >
          {loading
            ? Array(4).fill(null).map((_, i) => (
                <div key={i} className="p-6 animate-pulse">
                  <div className="h-3 w-24 bg-gray-800 rounded mb-3" />
                  <div className="h-8 w-16 bg-gray-700 rounded mb-2" />
                  <div className="h-3 w-20 bg-gray-800 rounded" />
                </div>
              ))
            : metrics.map((m) => <MetricCard key={m.id} metric={m} />)}
        </div>

        {/* Task list header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}
        >
          <span className="text-sm font-bold text-cream">Live Agent Tasks</span>
          <div className="flex gap-2">
            {(["all", "running", "complete", "queued"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className="text-xs px-3 py-1 rounded-full transition-all capitalize"
                style={{
                  background: filter === s ? "rgba(201,168,76,0.15)" : "transparent",
                  border: `1px solid ${filter === s ? "rgba(201,168,76,0.4)" : "rgba(255,255,255,0.1)"}`,
                  color: filter === s ? "#C9A84C" : "#6B7280",
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Tasks */}
        <div>
          {loading
            ? Array(5).fill(null).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-6 py-4 animate-pulse" style={{ borderBottom: "1px solid rgba(201,168,76,0.05)" }}>
                  <div className="h-5 w-12 bg-gray-800 rounded-full" />
                  <div className="h-4 flex-1 bg-gray-800 rounded" />
                  <div className="h-1 w-20 bg-gray-800 rounded" />
                  <div className="h-4 w-16 bg-gray-800 rounded" />
                </div>
              ))
            : filtered.map((t) => <TaskRow key={t.id} task={t} />)}
          {!loading && filtered.length === 0 && (
            <p className="text-center text-gray-600 py-12 text-sm">No tasks matching this filter.</p>
          )}
        </div>
      </div>
    </div>
  );
}
