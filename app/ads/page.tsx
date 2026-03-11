import { Nav } from "@/components/layout/Nav";
import { AdsDashboard } from "@/components/ads/AdsDashboard";

export const metadata = {
  title: "Paid Ads — nbrhd.",
  description: "Google Ads and Meta Ads performance dashboard.",
};

export default function AdsPage() {
  return (
    <>
      <Nav />
      <main className="max-w-7xl mx-auto px-8 py-12">
        <AdsDashboard />
      </main>
    </>
  );
}
