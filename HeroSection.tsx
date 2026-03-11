import Link from "next/link";

export function HeroSection() {
  return (
    <section
      className="relative min-h-screen flex flex-col items-center justify-center text-center px-8 py-24 overflow-hidden"
    >
      {/* Background glow */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "35%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 700,
          height: 700,
          background: "radial-gradient(circle, rgba(201,168,76,0.1) 0%, transparent 65%)",
        }}
      />
      {/* Grid pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-5"
        style={{
          backgroundImage: `linear-gradient(rgba(201,168,76,0.5) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(201,168,76,0.5) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      {/* Tag */}
      <span
        className="relative inline-block text-xs tracking-widest uppercase mb-8 px-4 py-1.5 rounded-full"
        style={{
          background: "rgba(201,168,76,0.1)",
          border: "1px solid rgba(201,168,76,0.3)",
          color: "#C9A84C",
        }}
      >
        AI Marketing Agents
      </span>

      {/* Headline */}
      <h1
        className="relative font-bold leading-tight text-cream mb-6"
        style={{ fontSize: "clamp(36px, 6vw, 84px)", maxWidth: 900 }}
      >
        Grow your brand faster<br />
        with{" "}
        <span style={{ color: "#C9A84C" }}>AI agents</span>
        <br />that actually work.
      </h1>

      <p
        className="relative text-gray-400 leading-relaxed mb-10"
        style={{ fontSize: 18, maxWidth: 560 }}
      >
        Nbrhd's AI agents fully manage your SEO, Paid Ads and Website —
        delivering measurable growth for a fraction of the cost of a traditional agency.
      </p>

      {/* CTAs */}
      <div className="relative flex gap-4 justify-center flex-wrap">
        <Link
          href="/dashboard"
          style={{ background: "#C9A84C", color: "#0B1120" }}
          className="px-8 py-4 rounded font-bold tracking-wider text-sm hover:opacity-90 transition-opacity"
        >
          See the Dashboard →
        </Link>
        <Link
          href="/agents"
          style={{
            background: "transparent",
            color: "#F5F0E8",
            border: "1px solid rgba(245,240,232,0.2)",
          }}
          className="px-8 py-4 rounded text-sm tracking-wider hover:border-cream transition-colors"
        >
          Meet the Agents
        </Link>
      </div>

      {/* Proof bar */}
      <div className="relative mt-20 flex gap-12 items-center opacity-40">
        {["Google Partner", "Meta Business Partner", "SOC 2 Certified", "5-Star Rated"].map((b) => (
          <span key={b} className="text-xs tracking-widest uppercase text-gray-500">
            {b}
          </span>
        ))}
      </div>
    </section>
  );
}
