import Link from "next/link";

const AGENTS = [
  {
    id: "seo",
    name: "SEO & GEO Agent",
    desc: "Data-driven keyword research, content creation, technical audits and GEO optimisation for AI search results — fully automated.",
    icon: "📈",
    tasks: 847,
    href: "/agents#seo",
    features: ["Keyword clustering", "Content generation", "Technical SEO", "GEO optimisation"],
  },
  {
    id: "ads",
    name: "Paid Ads Agent",
    desc: "Launch, split-test and scale Google & Meta campaigns with continuous optimisation toward your KPIs — 24/7 autonomous management.",
    icon: "🎯",
    tasks: 523,
    href: "/agents#ads",
    features: ["Google Ads", "Meta Ads", "A/B testing", "Budget optimisation"],
  },
  {
    id: "website",
    name: "Website Agent",
    desc: "Pixel-perfect landing pages, CRO audits, and conversion-optimised copy — shipped on autopilot based on your goals.",
    icon: "🌐",
    tasks: 291,
    href: "/agents#website",
    features: ["CRO audits", "Landing pages", "Copy writing", "UX recommendations"],
  },
];

export function AgentsSection() {
  return (
    <section className="py-24 px-8">
      <div className="max-w-6xl mx-auto">
        <p className="text-xs tracking-widest uppercase mb-3" style={{ color: "#C9A84C" }}>
          Our Agents
        </p>
        <h2
          className="font-bold text-cream leading-tight mb-4"
          style={{ fontSize: "clamp(28px, 4vw, 48px)" }}
        >
          Three agents.<br />One growth machine.
        </h2>
        <p className="text-gray-400 text-base leading-relaxed mb-14 max-w-xl">
          Each agent operates autonomously 24/7, handling strategy, execution and reporting.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {AGENTS.map((agent) => (
            <Link
              key={agent.id}
              href={agent.href}
              style={{
                background: "#1a2640",
                border: "1px solid rgba(201,168,76,0.12)",
                textDecoration: "none",
              }}
              className="rounded-xl p-8 block group hover:border-gold transition-colors duration-200"
            >
              <div className="text-4xl mb-5">{agent.icon}</div>
              <h3 className="text-lg font-bold text-cream mb-3">{agent.name}</h3>
              <p className="text-sm text-gray-400 leading-relaxed mb-6">{agent.desc}</p>

              <ul className="space-y-1 mb-6">
                {agent.features.map((f) => (
                  <li key={f} className="text-xs text-gray-500 flex items-center gap-2">
                    <span style={{ color: "#C9A84C" }}>✓</span> {f}
                  </li>
                ))}
              </ul>

              <p className="text-xs tracking-wider" style={{ color: "#C9A84C" }}>
                {agent.tasks.toLocaleString()} tasks completed this month
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
