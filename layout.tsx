import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import "./globals.css";

export const metadata: Metadata = {
  title: "nbrhd. — AI Marketing Agents for SEO, Ads & Growth",
  description:
    "Nbrhd's AI agents fully manage your SEO, Paid Ads and Website — delivering measurable growth for a fraction of the cost of a traditional agency.",
  openGraph: {
    title: "nbrhd. — AI Marketing Agents",
    description: "Grow your brand faster with AI agents that actually work.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
        variables: {
          colorPrimary: "#C9A84C",
          colorBackground: "#0B1120",
          colorInputBackground: "#1a2640",
          colorInputText: "#F5F0E8",
          colorText: "#F5F0E8",
          colorTextSecondary: "#6B7280",
          borderRadius: "6px",
          fontFamily: "Georgia, 'Times New Roman', serif",
        },
        elements: {
          card: {
            background: "#111827",
            border: "1px solid rgba(201,168,76,0.15)",
            boxShadow: "0 0 40px rgba(201,168,76,0.05)",
          },
          headerTitle: { color: "#F5F0E8", fontWeight: "700" },
          headerSubtitle: { color: "#6B7280" },
          socialButtonsBlockButton: {
            background: "#1a2640",
            border: "1px solid rgba(201,168,76,0.2)",
            color: "#F5F0E8",
          },
          formFieldInput: {
            background: "#1a2640",
            border: "1px solid rgba(201,168,76,0.2)",
            color: "#F5F0E8",
          },
          formButtonPrimary: {
            background: "#C9A84C",
            color: "#0B1120",
            fontWeight: "700",
          },
          footerActionLink: { color: "#C9A84C" },
          identityPreviewText: { color: "#F5F0E8" },
          userButtonAvatarBox: { width: 32, height: 32 },
        },
      }}
    >
      <html lang="en">
        <body className="bg-navy text-cream font-serif antialiased">{children}</body>
      </html>
    </ClerkProvider>
  );
}
