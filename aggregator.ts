/**
 * Unified Ads Aggregator
 *
 * Fetches from Google Ads and Meta in parallel, merges into a single
 * AdsSummary with cross-platform totals and per-platform breakdowns.
 */

import { fetchGoogleAdsData } from "./google";
import { fetchMetaAdsData } from "./meta";
import { AccountSummary, AdsSummary } from "./types";

// ─── Date helpers ─────────────────────────────────────────────────────────────

export function getDateRange(days = 30): { start: string; end: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);

  const fmt = (d: Date) => d.toISOString().split("T")[0];
  return { start: fmt(start), end: fmt(end) };
}

// ─── Aggregation helpers ──────────────────────────────────────────────────────

function sumAccounts(accounts: AccountSummary[]) {
  const impressions = accounts.reduce((s, a) => s + a.impressions, 0);
  const clicks = accounts.reduce((s, a) => s + a.clicks, 0);
  const spend = accounts.reduce((s, a) => s + a.spend, 0);
  const conversions = accounts.reduce((s, a) => s + a.conversions, 0);
  const conversionValue = accounts.reduce((s, a) => s + a.conversionValue, 0);

  return {
    impressions,
    clicks,
    spend,
    conversions,
    conversionValue,
    ctr: impressions > 0 ? clicks / impressions : 0,
    cpc: clicks > 0 ? spend / clicks : 0,
    cpa: conversions > 0 ? spend / conversions : 0,
    roas: spend > 0 ? conversionValue / spend : 0,
  };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export async function fetchAllAdsData(days = 30): Promise<AdsSummary> {
  const { start, end } = getDateRange(days);

  // Fetch both platforms in parallel, gracefully handle individual failures
  const [googleAccounts, metaAccounts] = await Promise.allSettled([
    fetchGoogleAdsData(start, end),
    fetchMetaAdsData(start, end),
  ]);

  const google: AccountSummary[] =
    googleAccounts.status === "fulfilled" ? googleAccounts.value : [];
  const meta: AccountSummary[] =
    metaAccounts.status === "fulfilled" ? metaAccounts.value : [];

  if (googleAccounts.status === "rejected") {
    console.error("Google Ads fetch failed:", googleAccounts.reason);
  }
  if (metaAccounts.status === "rejected") {
    console.error("Meta Ads fetch failed:", metaAccounts.reason);
  }

  const allAccounts = [...google, ...meta];
  const totals = sumAccounts(allAccounts);

  return {
    dateRange: { start, end },
    lastUpdated: new Date().toISOString(),
    accounts: allAccounts,
    totals,
    byPlatform: {
      google: google.length > 0 ? sumAccounts(google) : null,
      meta: meta.length > 0 ? sumAccounts(meta) : null,
    },
  };
}

// ─── Mock data for development (used when API keys not set) ──────────────────

export function getMockAdsSummary(days = 30): AdsSummary {
  const { start, end } = getDateRange(days);

  const generateDailyStats = (baseSpend: number, baseRoas: number) => {
    const stats = [];
    for (let i = days; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const date = d.toISOString().split("T")[0];
      const spend = baseSpend * (0.8 + Math.random() * 0.4);
      const roas = baseRoas * (0.85 + Math.random() * 0.3);
      const conversionValue = spend * roas;
      const impressions = Math.round(spend * 120 + Math.random() * 1000);
      const clicks = Math.round(impressions * (0.035 + Math.random() * 0.02));
      const conversions = Math.round(clicks * (0.04 + Math.random() * 0.03));
      stats.push({
        date,
        impressions,
        clicks,
        spend: Math.round(spend * 100) / 100,
        conversions,
        conversionValue: Math.round(conversionValue * 100) / 100,
        ctr: clicks / impressions,
        cpc: spend / clicks,
        cpa: conversions > 0 ? spend / conversions : 0,
        roas,
      });
    }
    return stats;
  };

  const googleCampaigns = [
    { name: "Search — Branded", spend: 1200, roas: 8.2, impressions: 45000, clicks: 2100, conversions: 84 },
    { name: "Search — Non-Branded", spend: 3400, roas: 3.1, impressions: 120000, clicks: 4800, conversions: 112 },
    { name: "Performance Max", spend: 2200, roas: 4.8, impressions: 380000, clicks: 5600, conversions: 98 },
    { name: "Display — Remarketing", spend: 640, roas: 5.6, impressions: 890000, clicks: 1800, conversions: 32 },
  ].map((c, i) => ({
    id: `g_${i}`,
    platform: "google" as const,
    accountId: "demo_google",
    accountName: "Nbrhd Demo — Google",
    name: c.name,
    status: "enabled" as const,
    objective: i === 0 ? "search" as const : i === 2 ? "sales" as const : "search" as const,
    budget: Math.round(c.spend * 1.1),
    currencyCode: "GBP",
    impressions: c.impressions,
    clicks: c.clicks,
    spend: c.spend,
    conversions: c.conversions,
    conversionValue: c.spend * c.roas,
    ctr: c.clicks / c.impressions,
    cpc: c.spend / c.clicks,
    cpa: c.spend / c.conversions,
    roas: c.roas,
    dailyStats: generateDailyStats(c.spend / days, c.roas),
  }));

  const metaCampaigns = [
    { name: "Prospecting — Lookalike", spend: 1800, roas: 3.4, impressions: 520000, clicks: 6200, conversions: 68 },
    { name: "Retargeting — Website Visitors", spend: 920, roas: 6.2, impressions: 180000, clicks: 3100, conversions: 74 },
    { name: "Awareness — Video Views", spend: 580, roas: 1.8, impressions: 940000, clicks: 2400, conversions: 18 },
  ].map((c, i) => ({
    id: `m_${i}`,
    platform: "meta" as const,
    accountId: "demo_meta",
    accountName: "Nbrhd Demo — Meta",
    name: c.name,
    status: i === 2 ? "paused" as const : "enabled" as const,
    objective: i === 0 ? "sales" as const : i === 1 ? "sales" as const : "awareness" as const,
    budget: Math.round(c.spend * 1.15 / days),
    currencyCode: "GBP",
    impressions: c.impressions,
    clicks: c.clicks,
    spend: c.spend,
    conversions: c.conversions,
    conversionValue: c.spend * c.roas,
    ctr: c.clicks / c.impressions,
    cpc: c.spend / c.clicks,
    cpa: c.spend / c.conversions,
    roas: c.roas,
    dailyStats: generateDailyStats(c.spend / days, c.roas),
  }));

  const googleSummary = sumAccounts([{
    platform: "google", accountId: "demo_google", accountName: "Nbrhd Demo — Google", currencyCode: "GBP",
    impressions: googleCampaigns.reduce((s, c) => s + c.impressions, 0),
    clicks: googleCampaigns.reduce((s, c) => s + c.clicks, 0),
    spend: googleCampaigns.reduce((s, c) => s + c.spend, 0),
    conversions: googleCampaigns.reduce((s, c) => s + c.conversions, 0),
    conversionValue: googleCampaigns.reduce((s, c) => s + c.conversionValue, 0),
    ctr: 0, cpc: 0, cpa: 0, roas: 0, campaigns: googleCampaigns,
  }]);

  const metaSummary = sumAccounts([{
    platform: "meta", accountId: "demo_meta", accountName: "Nbrhd Demo — Meta", currencyCode: "GBP",
    impressions: metaCampaigns.reduce((s, c) => s + c.impressions, 0),
    clicks: metaCampaigns.reduce((s, c) => s + c.clicks, 0),
    spend: metaCampaigns.reduce((s, c) => s + c.spend, 0),
    conversions: metaCampaigns.reduce((s, c) => s + c.conversions, 0),
    conversionValue: metaCampaigns.reduce((s, c) => s + c.conversionValue, 0),
    ctr: 0, cpc: 0, cpa: 0, roas: 0, campaigns: metaCampaigns,
  }]);

  const totals = {
    impressions: googleSummary.impressions + metaSummary.impressions,
    clicks: googleSummary.clicks + metaSummary.clicks,
    spend: googleSummary.spend + metaSummary.spend,
    conversions: googleSummary.conversions + metaSummary.conversions,
    conversionValue: googleSummary.conversionValue + metaSummary.conversionValue,
    ctr: 0, cpc: 0, cpa: 0, roas: 0,
  };
  totals.ctr = totals.impressions > 0 ? totals.clicks / totals.impressions : 0;
  totals.cpc = totals.clicks > 0 ? totals.spend / totals.clicks : 0;
  totals.cpa = totals.conversions > 0 ? totals.spend / totals.conversions : 0;
  totals.roas = totals.spend > 0 ? totals.conversionValue / totals.spend : 0;

  return {
    dateRange: { start, end },
    lastUpdated: new Date().toISOString(),
    accounts: [
      { platform: "google", accountId: "demo_google", accountName: "Nbrhd Demo — Google", currencyCode: "GBP", ...googleSummary, campaigns: googleCampaigns },
      { platform: "meta", accountId: "demo_meta", accountName: "Nbrhd Demo — Meta", currencyCode: "GBP", ...metaSummary, campaigns: metaCampaigns },
    ],
    totals,
    byPlatform: { google: googleSummary, meta: metaSummary },
  };
}

function sumAccounts(accounts: AccountSummary[]) {
  const impressions = accounts.reduce((s, a) => s + a.impressions, 0);
  const clicks = accounts.reduce((s, a) => s + a.clicks, 0);
  const spend = accounts.reduce((s, a) => s + a.spend, 0);
  const conversions = accounts.reduce((s, a) => s + a.conversions, 0);
  const conversionValue = accounts.reduce((s, a) => s + a.conversionValue, 0);
  return {
    impressions, clicks, spend, conversions, conversionValue,
    ctr: impressions > 0 ? clicks / impressions : 0,
    cpc: clicks > 0 ? spend / clicks : 0,
    cpa: conversions > 0 ? spend / conversions : 0,
    roas: spend > 0 ? conversionValue / spend : 0,
  };
}
