import Link from "next/link";

export function Footer() {
  return (
    <footer style={{ borderTop: "1px solid rgba(201,168,76,0.1)" }} className="mt-24">
      <div className="max-w-7xl mx-auto px-8 py-12 flex flex-col md:flex-row justify-between items-center gap-6">
        <span className="text-cream font-bold text-lg tracking-widest">
          nbrhd<span style={{ color: "#C9A84C" }}>.</span>
        </span>
        <div className="flex gap-8">
          {["Agents", "Pricing", "Blog", "Careers"].map((l) => (
            <Link
              key={l}
              href={`/${l.toLowerCase()}`}
              className="text-sm text-gray-500 hover:text-cream transition-colors"
              style={{ textDecoration: "none" }}
            >
              {l}
            </Link>
          ))}
        </div>
        <p className="text-sm text-gray-600">© 2025 Nbrhd. All rights reserved.</p>
      </div>
    </footer>
  );
}
