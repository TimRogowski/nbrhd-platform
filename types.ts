// ─── Shared Ads Types ─────────────────────────────────────────────────────────

export type AdPlatform = "google" | "meta";
export type AdStatus = "enabled" | "paused" | "removed" | "unknown";
export type CampaignObjective =
  | "search"
  | "display"
  | "shopping"
  | "video"
  | "awareness"
  | "traffic"
  | "engagement"
  | "leads"
  | "sales"
  | "app_promotion"
  | "unknown";

/** One day of performance data for a campaign, ad set, or ad */
export interface DailyStats {
  date: string; // YYYY-MM-DD
  impressions: number;
  clicks: number;
  spend: number; // in account currency
  conversions: number;
  conversionValue: number;
  ctr: number;   // 0–1
  cpc: number;   // cost per click
  cpa: number;   // cost per acquisition (conversion)
  roas: number;  // return on ad spend (conversionValue / spend)
}

/** Aggregated over a date range */
export interface CampaignSummary {
  id: string;
  platform: AdPlatform;
  accountId: string;
  accountName: string;
  name: string;
  status: AdStatus;
  objective: CampaignObjective;
  budget: number;       // daily budget in account currency
  currencyCode: string;

  // Date range totals
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
  conversionValue: number;
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;

  // Trend data (last 30 days)
  dailyStats: DailyStats[];
}

/** Top-level account performance */
export interface AccountSummary {
  platform: AdPlatform;
  accountId: string;
  accountName: string;
  currencyCode: string;
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
  conversionValue: number;
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
  campaigns: CampaignSummary[];
}

/** Cross-platform unified summary */
export interface AdsSummary {
  dateRange: { start: string; end: string };
  lastUpdated: string;
  accounts: AccountSummary[];
  totals: {
    impressions: number;
    clicks: number;
    spend: number;
    conversions: number;
    conversionValue: number;
    ctr: number;
    cpc: number;
    cpa: number;
    roas: number;
  };
  byPlatform: {
    google: Omit<AdsSummary["totals"], never> | null;
    meta: Omit<AdsSummary["totals"], never> | null;
  };
}

/** AI agent recommendation */
export interface AdRecommendation {
  campaignId: string;
  campaignName: string;
  platform: AdPlatform;
  type: "pause" | "scale" | "budget_increase" | "budget_decrease" | "copy_test" | "audience_expand";
  priority: "high" | "medium" | "low";
  reasoning: string;
  estimatedImpact: string;
}
