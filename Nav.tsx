"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";

const PUBLIC_NAV = [
  { href: "/agents", label: "Agents" },
  { href: "/pricing", label: "Pricing" },
];

const AUTHED_NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/ads", label: "Ads" },
  { href: "/analytics", label: "Analytics" },
  { href: "/content", label: "Content" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav
      style={{
        background: "rgba(11,17,32,0.95)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(201,168,76,0.12)",
      }}
      className="sticky top-0 z-50"
    >
      <div className="max-w-7xl mx-auto px-8 h-16 flex items-center justify-between">
        <Link href="/" className="text-cream font-bold text-xl tracking-widest hover:opacity-80 transition-opacity" style={{ textDecoration: "none" }}>
          nbrhd<span style={{ color: "#C9A84C" }}>.</span>
        </Link>

        <ul className="hidden md:flex gap-8 list-none m-0 p-0 items-center">
          {PUBLIC_NAV.map((link) => (
            <li key={link.href}>
              <Link href={link.href} style={{ color: pathname === link.href ? "#C9A84C" : "#E8E0D0", textDecoration: "none" }} className="text-sm tracking-wider transition-colors hover:text-cream">
                {link.label}
              </Link>
            </li>
          ))}
          <SignedIn>
            {AUTHED_NAV.map((link) => (
              <li key={link.href}>
                <Link href={link.href} style={{ color: pathname.startsWith(link.href) ? "#C9A84C" : "#E8E0D0", textDecoration: "none" }} className="text-sm tracking-wider transition-colors hover:text-cream">
                  {link.label}
                </Link>
              </li>
            ))}
          </SignedIn>
        </ul>

        <div className="flex items-center gap-4">
          <SignedOut>
            <Link href="/sign-in" className="hidden md:block text-sm transition-colors hover:text-cream" style={{ color: "#9CA3AF", textDecoration: "none" }}>Log in</Link>
            <Link href="/sign-up" style={{ background: "#C9A84C", color: "#0B1120" }} className="px-5 py-2 rounded text-sm font-bold tracking-wider hover:opacity-90 transition-opacity">Get Started</Link>
          </SignedOut>
          <SignedIn>
            <UserButton afterSignOutUrl="/" appearance={{ elements: { avatarBox: { width: 34, height: 34, border: "1px solid rgba(201,168,76,0.3)" }, userButtonPopoverCard: { background: "#111827", border: "1px solid rgba(201,168,76,0.15)" }, userButtonPopoverActionButtonText: { color: "#E8E0D0" } } }} />
          </SignedIn>
        </div>
      </div>
    </nav>
  );
}
