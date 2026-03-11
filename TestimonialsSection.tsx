const TESTIMONIALS = [
  {
    quote: "Since starting with Nbrhd, our qualified leads graph has just been up and to the right. Best marketing investment we've made by far.",
    name: "Tom Z.",
    role: "Director, Accounting Firm",
    initials: "TZ",
  },
  {
    quote: "Started using Nbrhd for blog content and SEO. We saw a direct increase in traffic and quality leads within the first two months.",
    name: "Richard F.",
    role: "Partner, Law Firm",
    initials: "RF",
  },
  {
    quote: "Nbrhd replaces an entire marketing team for us. Incredible job managing technical SEO and generating content that actually converts.",
    name: "Jason B.",
    role: "CEO, Finance Company",
    initials: "JB",
  },
  {
    quote: "We've seen a huge uptick in organic traffic. They consistently improve our rankings and the whole process is completely seamless.",
    name: "David A.",
    role: "Founder, SaaS Startup",
    initials: "DA",
  },
];

export function TestimonialsSection() {
  return (
    <section className="py-24 px-8">
      <div className="max-w-6xl mx-auto">
        <p className="text-xs tracking-widest uppercase mb-3 text-center" style={{ color: "#C9A84C" }}>
          Results
        </p>
        <h2 className="text-4xl font-bold text-cream text-center mb-14">
          Businesses that chose AI over agencies.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="p-8 rounded-xl"
              style={{ background: "#111827", border: "1px solid rgba(201,168,76,0.08)" }}
            >
              <p className="text-2xl mb-6" style={{ color: "#C9A84C" }}>"</p>
              <p className="text-cream leading-relaxed mb-6 text-base">{t.quote}</p>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{ background: "rgba(201,168,76,0.15)", color: "#C9A84C" }}
                >
                  {t.initials}
                </div>
                <div>
                  <p className="text-sm font-bold text-cream">{t.name}</p>
                  <p className="text-xs text-gray-500">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
