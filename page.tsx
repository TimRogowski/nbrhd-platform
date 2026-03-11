import { Nav } from "@/components/layout/Nav";
import { ContentDashboard } from "@/components/content/ContentDashboard";

export const metadata = {
  title: "Content — nbrhd.",
  description: "All content created by your AI agents.",
};

export default function ContentPage() {
  return (
    <>
      <Nav />
      <main className="max-w-7xl mx-auto px-8 py-12">
        <ContentDashboard />
      </main>
    </>
  );
}
