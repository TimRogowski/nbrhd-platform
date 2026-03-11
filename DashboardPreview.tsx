import Link from "next/link";

const PREVIEW_TASKS = [
  { agent: "SEO", title: "Keyword cluster analysis — 'commercial roofing'", status: "running", progress: 68, color: "#C9A84C" },
  { agent: "Ads", title: "A/B test copy for Google Search campaign", status: "complete", progress: 100, color: "#60A5FA" },
  { agent: "Website", title: "CRO audit of homepage hero section", status: "running", progress: 34, color: "#A78BFA" },
  { agent: "SEO", title: "Publish 3 long-form blog posts to CMS", status: "complete", progress: 100, color: "#C9A84C" },
];

const STATUS_COLORS: Record<string, string> = {
  running: "#C9A84C",
  complete: "#10B981",
  queued: "#6B7280",
};

export function DashboardPreview() {
  return (
    <section className="py-24 px-8" style={{ background: "#0D1526" }}>
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row gap-16 items-center">
          {/* Copy */}
          <div className="md:w-2/5 shrink-0">
            <p className="text-xs tracking-widest uppercase mb-3" style={{ color: "#C9A84C" }}>
              Dashboard
            </p>
            <h2 className="text-4xl font-bold text-cream leading-tight mb-4">
              Always on.<br />Always reporting.
            </h2>
            <p className="text-gray-400 leading-relaxed mb-8">
              Your agents run around the clock and report back in plain English. Every task, every result, every win — tracked in one place.
            </p>
            <Link
              href="/dashboard"
              style={{ background: "#C9A84C", color: "#0B1120" }}
              className="inline-block px-6 py-3 rounded font-bold text-sm tracking-wider hover:opacity-90 transition-opacity"
            >
              Open Dashboard →
            </Link>
          </div>

          {/* Preview */}
          <div className="flex-1 w-full">
            <div
              className="rounded-2xl overflow-hidden"
              style={{ background: "#111827", border: "1px solid rgba(201,168,76,0.1)" }}
            >
              {/* Header */}
              <div
                className="flex items-center gap-2 px-5 py-3"
                style={{ borderBottom: "1px solid rgba(201,168,76,0.08)" }}
              >
                <div className="w-2.5 h-2.5 rounded-full bg-red-500 opacity-60" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500 opacity-60" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500 opacity-60" />
                <span className="ml-3 text-xs text-gray-600 tracking-wider">nbrhd. — Agent Dashboard</span>
              </div>

              {/* Mini metrics */}
              <div
                className="grid grid-cols-4"
                style={{ borderBottom: "1px solid rgba(201,168,76,0.06)" }}
              >
                {[
                  { label: "Sessions", val: "48.2k", up: true },
                  { label: "ROAS", val: "4.7×", up: true },
                  { label: "Leads", val: "312", up: true },
                  { label: "Position", val: "3.2", up: true },
                ].map((m) => (
                  <div key={m.label} className="px-4 py-4" style={{ borderRight: "1px solid rgba(201,168,76,0.06)" }}>
                    <p className="text-xs text-gray-600 mb-1">{m.label}</p>
                    <p className="text-lg font-bold text-cream">{m.val}</p>
                    <p className="text-xs" style={{ color: "#10B981" }}>↑ this month</p>
                  </div>
                ))}
              </div>

              {/* Task list */}
              {PREVIEW_TASKS.map((task, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 px-5 py-3"
                  style={{ borderBottom: "1px solid rgba(201,168,76,0.04)" }}
                >
                  <span
                    className="text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0"
                    style={{ color: task.color, background: `${task.color}18` }}
                  >
                    {task.agent}
                  </span>
                  <span className="text-xs text-gray-400 flex-1 truncate">{task.title}</span>
                  <div className="w-16 h-1 rounded-full shrink-0" style={{ background: "rgba(255,255,255,0.08)" }}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${task.progress}%`, background: STATUS_COLORS[task.status] }}
                    />
                  </div>
                  <span className="text-xs shrink-0 flex items-center gap-1" style={{ color: STATUS_COLORS[task.status] }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: STATUS_COLORS[task.status], display: "inline-block" }} />
                    {task.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
