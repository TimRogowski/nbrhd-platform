const PLANS = [
  {
    tier: "Starter",
    price: "$799",
    per: "/month",
    featured: false,
    summary: "For small businesses ready to grow organically.",
    features: [
      "SEO & GEO Agent",
      "Up to 8 content pieces/month",
      "Monthly performance report",
      "Technical SEO audit",
      "Email support",
    ],
    cta: "Start free trial",
  },
  {
    tier: "Growth",
    price: "$1,899",
    per: "/month",
    featured: true,
    summary: "For businesses scaling paid and organic together.",
    features: [
      "SEO + Paid Ads Agent",
      "Up to 24 content pieces/month",
      "Weekly performance reports",
      "Live agent dashboard",
      "Google & Meta campaign management",
      "Slack support",
    ],
    cta: "Start free trial",
  },
  {
    tier: "Scale",
    price: "$3,499",
    per: "/month",
    featured: false,
    summary: "For ambitious brands replacing their full marketing team.",
    features: [
      "All 3 Agents",
      "Unlimited content generation",
      "Daily reporting",
      "Dedicated account lead",
      "Custom integrations",
      "Priority support",
    ],
    cta: "Talk to sales",
  },
];

export function PricingSection() {
  return (
    <section className="py-24 px-8">
      <div className="max-w-6xl mx-auto">
        <p className="text-xs tracking-widest uppercase mb-3 text-center" style={{ color: "#C9A84C" }}>
          Pricing
        </p>
        <h2 className="text-4xl font-bold text-cream text-center leading-tight mb-3">
          Less than one hire.<br />The output of a full team.
        </h2>
        <p className="text-gray-400 text-center mb-14">14-day free trial included. No lock-in contracts.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.tier}
              className="rounded-xl p-8 relative"
              style={{
                background: plan.featured ? "#1a2640" : "transparent",
                border: plan.featured ? `1px solid #C9A84C` : "1px solid rgba(201,168,76,0.15)",
              }}
            >
              {plan.featured && (
                <span
                  className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-bold tracking-wider px-4 py-1 rounded-full"
                  style={{ background: "#C9A84C", color: "#0B1120" }}
                >
                  Most Popular
                </span>
              )}

              <p className="text-xs tracking-widest uppercase mb-4" style={{ color: "#C9A84C" }}>
                {plan.tier}
              </p>
              <p className="text-5xl font-bold text-cream mb-1">{plan.price}</p>
              <p className="text-sm text-gray-500 mb-2">{plan.per}, billed monthly</p>
              <p className="text-sm text-gray-400 mb-6 leading-relaxed">{plan.summary}</p>

              <div className="space-y-2.5 mb-8">
                {plan.features.map((f) => (
                  <div key={f} className="flex items-start gap-2.5 text-sm text-cream-dim" style={{ color: "#E8E0D0" }}>
                    <span className="mt-0.5 shrink-0" style={{ color: "#C9A84C" }}>✓</span>
                    <span>{f}</span>
                  </div>
                ))}
              </div>

              <button
                className="w-full py-3 rounded font-bold text-sm tracking-wider transition-opacity hover:opacity-90"
                style={{
                  background: plan.featured ? "#C9A84C" : "transparent",
                  color: plan.featured ? "#0B1120" : "#F5F0E8",
                  border: plan.featured ? "none" : "1px solid rgba(201,168,76,0.3)",
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-gray-600 mt-10">
          All prices in USD. GST/VAT may apply. Need a custom plan?{" "}
          <a href="mailto:hello@nbrhd.com" style={{ color: "#C9A84C" }}>
            Contact us
          </a>
        </p>
      </div>
    </section>
  );
}
