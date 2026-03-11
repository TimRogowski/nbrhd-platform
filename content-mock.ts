export type ContentType = "blog_post" | "landing_page" | "ad_copy" | "email" | "social";
export type ContentStatus = "draft" | "review" | "published" | "archived";

export interface ContentPiece {
  id: string;
  type: ContentType;
  title: string;
  slug: string | null;
  status: ContentStatus;
  target_keywords: string[] | null;
  word_count: number | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  meta_description: string | null;
  body: string | null;
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

export function getMockContentPieces(): ContentPiece[] {
  return [
    {
      id: "cnt_001",
      type: "blog_post",
      title: "The Complete Guide to Flat Roof Maintenance in 2025",
      slug: "flat-roof-maintenance-guide-2025",
      status: "published",
      target_keywords: ["flat roof maintenance", "flat roof repair", "EPDM roof care"],
      word_count: 2840,
      published_at: daysAgo(3),
      created_at: daysAgo(5),
      updated_at: daysAgo(3),
      meta_description: "Everything you need to know about maintaining a flat roof — from seasonal inspections to emergency repairs.",
      body: null,
    },
    {
      id: "cnt_002",
      type: "blog_post",
      title: "Pitched vs Flat Roofs: Which Is Right for Your Commercial Property?",
      slug: "pitched-vs-flat-roof-commercial",
      status: "published",
      target_keywords: ["commercial roofing options", "flat roof vs pitched roof", "commercial roof types"],
      word_count: 2210,
      published_at: daysAgo(8),
      created_at: daysAgo(10),
      updated_at: daysAgo(8),
      meta_description: "A practical comparison of flat and pitched roofing for commercial buildings, covering cost, lifespan, and weather performance.",
      body: null,
    },
    {
      id: "cnt_003",
      type: "blog_post",
      title: "5 Warning Signs Your Roof Needs Replacing (Not Just Repairing)",
      slug: "roof-replacement-warning-signs",
      status: "review",
      target_keywords: ["roof replacement signs", "when to replace roof", "roof damage assessment"],
      word_count: 1680,
      published_at: null,
      created_at: daysAgo(2),
      updated_at: daysAgo(1),
      meta_description: "Learn the five key indicators that your commercial roof needs full replacement rather than a patch repair.",
      body: null,
    },
    {
      id: "cnt_004",
      type: "blog_post",
      title: "How Much Does a Commercial Roof Replacement Cost in the UK?",
      slug: "commercial-roof-replacement-cost-uk",
      status: "draft",
      target_keywords: ["commercial roof replacement cost", "roofing prices UK", "flat roof cost per m2"],
      word_count: 1920,
      published_at: null,
      created_at: daysAgo(1),
      updated_at: daysAgo(1),
      meta_description: null,
      body: null,
    },
    {
      id: "cnt_005",
      type: "landing_page",
      title: "Commercial Roofing Manchester — Emergency Repairs & Replacement",
      slug: "commercial-roofing-manchester",
      status: "published",
      target_keywords: ["commercial roofing manchester", "emergency roof repair manchester", "roofing contractor manchester"],
      word_count: 820,
      published_at: daysAgo(14),
      created_at: daysAgo(16),
      updated_at: daysAgo(14),
      meta_description: "Fast, reliable commercial roofing in Manchester. Emergency repairs, full replacements, and free surveys.",
      body: null,
    },
    {
      id: "cnt_006",
      type: "landing_page",
      title: "Industrial Roof Coatings — Extend Your Roof's Life by 15 Years",
      slug: "industrial-roof-coatings",
      status: "review",
      target_keywords: ["industrial roof coatings", "liquid roof coating", "roof waterproofing"],
      word_count: 740,
      published_at: null,
      created_at: daysAgo(4),
      updated_at: daysAgo(2),
      meta_description: "Liquid roof coatings that add 15+ years to an ageing commercial roof. Fast application, no disruption.",
      body: null,
    },
    {
      id: "cnt_007",
      type: "ad_copy",
      title: "Google Search — Brand Awareness Campaign (3 variants)",
      slug: null,
      status: "published",
      target_keywords: ["commercial roofing", "flat roof repair"],
      word_count: 180,
      published_at: daysAgo(6),
      created_at: daysAgo(7),
      updated_at: daysAgo(6),
      meta_description: null,
      body: "Headline 1: Commercial Roofing Experts\nHeadline 2: Free Survey — Same Week\nHeadline 3: 25 Years Experience\nDescription: Trusted by 500+ businesses across the UK. Emergency repairs, full replacements, and preventative maintenance. Call today.\n\n---\n\nHeadline 1: Flat Roof Repairs From £299\nHeadline 2: Guaranteed Workmanship\nHeadline 3: Manchester & North West\nDescription: Fast turnaround flat roof repairs. EPDM, GRP, and felt roofing specialists. No call-out fee. Free no-obligation quote.\n\n---\n\nHeadline 1: Is Your Roof Leaking?\nHeadline 2: Emergency Cover 24/7\nHeadline 3: Fixed Price Quotes\nDescription: Don't let a leak become a disaster. Our roofing team responds within 4 hours. Fully insured. All work guaranteed for 10 years.",
    },
    {
      id: "cnt_008",
      type: "ad_copy",
      title: "Meta Ads — Retargeting Copy (Quote Page Visitors)",
      slug: null,
      status: "draft",
      target_keywords: [],
      word_count: 95,
      published_at: null,
      created_at: daysAgo(1),
      updated_at: daysAgo(1),
      meta_description: null,
      body: "Primary text: Still thinking about your roof? Get a free survey this week — no commitment, no pressure. Our team covers the whole North West.\n\nHeadline: Free Roof Survey This Week\nDescription: Trusted by 500+ businesses. Fully insured.",
    },
    {
      id: "cnt_009",
      type: "email",
      title: "Monthly Newsletter — October 2025",
      slug: null,
      status: "published",
      target_keywords: null,
      word_count: 480,
      published_at: daysAgo(20),
      created_at: daysAgo(22),
      updated_at: daysAgo(20),
      meta_description: null,
      body: null,
    },
    {
      id: "cnt_010",
      type: "email",
      title: "Win-Back Campaign — Lapsed Enquiries (6 months+)",
      slug: null,
      status: "review",
      target_keywords: null,
      word_count: 310,
      published_at: null,
      created_at: daysAgo(3),
      updated_at: daysAgo(2),
      meta_description: null,
      body: null,
    },
    {
      id: "cnt_011",
      type: "social",
      title: "LinkedIn — Thought Leadership (4 posts)",
      slug: null,
      status: "published",
      target_keywords: null,
      word_count: 420,
      published_at: daysAgo(5),
      created_at: daysAgo(6),
      updated_at: daysAgo(5),
      meta_description: null,
      body: null,
    },
    {
      id: "cnt_012",
      type: "blog_post",
      title: "GRP vs EPDM Roofing: A Commercial Property Owner's Guide",
      slug: "grp-vs-epdm-roofing-guide",
      status: "draft",
      target_keywords: ["GRP roofing", "EPDM roofing", "flat roof materials comparison"],
      word_count: 2100,
      published_at: null,
      created_at: daysAgo(0),
      updated_at: daysAgo(0),
      meta_description: null,
      body: null,
    },
  ];
}
