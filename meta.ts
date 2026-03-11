/**
 * Meta Marketing API Client
 *
 * Uses the Meta Marketing API v20.0 (REST).
 * Docs: https://developers.facebook.com/docs/marketing-apis
 *
 * Required env vars:
 *   META_APP_ID
 *   META_APP_SECRET
 *   META_ACCESS_TOKEN       (long-lived user or system user token)
 *   META_AD_ACCOUNT_IDS     (comma-separated, with act_ prefix)
 */

import {
  AccountSummary,
  CampaignSummary,
  DailyStats,
  AdStatus,
  CampaignObjective,
} from "./types";

const META_API_VERSION = "v20.0";
const META_BASE = `https://graph.facebook.com/${META_API_VERSION}`;

// ─── Config ───────────────────────────────────────────────────────────────────

function getConfig() {
  const accessToken = process.env.META_ACCESS_TOKEN;
  const adAccountIds = process.env.META_AD_ACCOUNT_IDS?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];

  if (!accessToken) {
    throw new Error("Missing META_ACCESS_TOKEN environment variable.");
  }

  return { accessToken, adAccountIds };
}

// ─── Fetch helper ─────────────────────────────────────────────────────────────

async function metaGet<T>(path: string, params: Record<string, string>, accessToken: string): Promise<T> {
  const url = new URL(`${META_BASE}${path}`);
  url.searchParams.set("access_token", accessToken);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString());
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Meta API error on ${path}: ${err}`);
  }
  return res.json();
}

/** Handles Meta's cursor-based pagination automatically */
async function metaGetAll<T>(
  path: string,
  params: Record<string, string>,
  accessToken: string
): Promise<T[]> {
  const results: T[] = [];
  let nextUrl: string | null = null;

  const firstPage = await metaGet<{ data: T[]; paging?: { next?: string } }>(path, params, accessToken);
  results.push(...(firstPage.data ?? []));
  nextUrl = firstPage.paging?.next ?? null;

  while (nextUrl) {
    const res = await fetch(nextUrl);
    if (!res.ok) break;
    const page = await res.json() as { data: T[]; paging?: { next?: string } };
    results.push(...(page.data ?? []));
    nextUrl = page.paging?.next ?? null;
  }

  return results;
}

// ─── Type mappers ─────────────────────────────────────────────────────────────

function mapStatus(status: string): AdStatus {
  switch (status?.toUpperCase()) {
    case "ACTIVE": return "enabled";
    case "PAUSED": return "paused";
    case "DELETED":
    case "ARCHIVED": return "removed";
    default: return "unknown";
  }
}

function mapObjective(objective: string): CampaignObjective {
  const o = objective?.toUpperCase() ?? "";
  if (o.includes("AWARENESS") || o.includes("BRAND")) return "awareness";
  if (o.includes("TRAFFIC") || o.includes("LINK_CLICKS")) return "traffic";
  if (o.includes("ENGAGEMENT")) return "engagement";
  if (o.includes("LEAD")) return "leads";
  if (o.includes("SALES") || o.includes("CONVERSIONS") || o.includes("PURCHASE")) return "sales";
  if (o.includes("APP")) return "app_promotion";
  if (o.includes("VIDEO")) return "video";
  return "unknown";
}

function safe(val: unknown): number {
  const n = Number(val);
  return isNaN(n) ? 0 : n;
}

// ─── Insights fields ──────────────────────────────────────────────────────────

const INSIGHT_FIELDS = [
  "impressions",
  "clicks",
  "spend",
  "actions",
  "action_values",
  "ctr",
  "cpc",
  "cost_per_action_type",
].join(",");

function extractConversions(actions: Array<{ action_type: string; value: string }> | undefined) {
  if (!actions) return 0;
  const purchaseActions = actions.filter((a) =>
    ["purchase", "offsite_conversion.fb_pixel_purchase", "omni_purchase"].includes(a.action_type)
  );
  return purchaseActions.reduce((sum, a) => sum + safe(a.value), 0);
}

function extractConversionValue(actionValues: Array<{ action_type: string; value: string }> | undefined) {
  if (!actionValues) return 0;
  const purchaseValues = actionValues.filter((a) =>
    ["purchase", "offsite_conversion.fb_pixel_purchase", "omni_purchase"].includes(a.action_type)
  );
  return purchaseValues.reduce((sum, a) => sum + safe(a.value), 0);
}

// ─── Main fetch ───────────────────────────────────────────────────────────────

export async function fetchMetaAdsData(
  startDate: string,
  endDate: string
): Promise<AccountSummary[]> {
  const { accessToken, adAccountIds } = getConfig();

  if (adAccountIds.length === 0) {
    console.warn("META_AD_ACCOUNT_IDS not set — returning empty data");
    return [];
  }

  const accounts: AccountSummary[] = [];

  for (const accountId of adAccountIds) {
    try {
      // ── 1. Account info ──────────────────────────────────────────────────
      const accountInfo = await metaGet<{ name: string; currency: string; id: string }>(
        `/${accountId}`,
        { fields: "name,currency,id" },
        accessToken
      );

      const accountName = accountInfo.name ?? accountId;
      const currencyCode = accountInfo.currency ?? "USD";
      const datePreset = `${startDate}_${endDate}`;

      // ── 2. Campaigns ─────────────────────────────────────────────────────
      type MetaCampaign = { id: string; name: string; status: string; objective: string; daily_budget?: string; lifetime_budget?: string };
      const metaCampaigns = await metaGetAll<MetaCampaign>(
        `/${accountId}/campaigns`,
        {
          fields: "id,name,status,objective,daily_budget,lifetime_budget",
          limit: "200",
        },
        accessToken
      );

      // ── 3. Campaign insights (summary) ───────────────────────────────────
      type InsightRow = {
        campaign_id: string;
        impressions: string;
        clicks: string;
        spend: string;
        ctr: string;
        cpc: string;
        actions?: Array<{ action_type: string; value: string }>;
        action_values?: Array<{ action_type: string; value: string }>;
      };

      const campaignInsights = await metaGetAll<InsightRow>(
        `/${accountId}/insights`,
        {
          level: "campaign",
          fields: `campaign_id,${INSIGHT_FIELDS}`,
          time_range: JSON.stringify({ since: startDate, until: endDate }),
          limit: "200",
        },
        accessToken
      );

      // ── 4. Daily breakdown ───────────────────────────────────────────────
      type DailyInsightRow = InsightRow & { date_start: string; campaign_id: string };
      const dailyInsights = await metaGetAll<DailyInsightRow>(
        `/${accountId}/insights`,
        {
          level: "campaign",
          fields: `campaign_id,date_start,${INSIGHT_FIELDS}`,
          time_range: JSON.stringify({ since: startDate, until: endDate }),
          time_increment: "1",
          limit: "500",
        },
        accessToken
      );

      // Index insights by campaign id
      const insightsByCampaign = new Map<string, InsightRow>();
      for (const ins of campaignInsights) {
        insightsByCampaign.set(ins.campaign_id, ins);
      }

      // Index daily stats by campaign id → date
      const dailyByCampaign = new Map<string, Map<string, DailyStats>>();
      for (const row of dailyInsights) {
        const cid = row.campaign_id;
        const date = row.date_start;
        if (!dailyByCampaign.has(cid)) dailyByCampaign.set(cid, new Map());

        const spend = safe(row.spend);
        const impressions = safe(row.impressions);
        const clicks = safe(row.clicks);
        const conversions = extractConversions(row.actions);
        const conversionValue = extractConversionValue(row.action_values);

        dailyByCampaign.get(cid)!.set(date, {
          date,
          impressions,
          clicks,
          spend,
          conversions,
          conversionValue,
          ctr: impressions > 0 ? clicks / impressions : 0,
          cpc: clicks > 0 ? spend / clicks : 0,
          cpa: conversions > 0 ? spend / conversions : 0,
          roas: spend > 0 ? conversionValue / spend : 0,
        });
      }

      // ── 5. Build campaigns ───────────────────────────────────────────────
      const campaigns: CampaignSummary[] = [];
      let accImpressions = 0, accClicks = 0, accSpend = 0,
          accConversions = 0, accConversionValue = 0;

      for (const campaign of metaCampaigns) {
        const ins = insightsByCampaign.get(campaign.id);
        const spend = safe(ins?.spend);
        const impressions = safe(ins?.impressions);
        const clicks = safe(ins?.clicks);
        const conversions = extractConversions(ins?.actions);
        const conversionValue = extractConversionValue(ins?.action_values);
        const budget = safe(campaign.daily_budget ?? campaign.lifetime_budget) / 100; // Meta returns cents

        accImpressions += impressions;
        accClicks += clicks;
        accSpend += spend;
        accConversions += conversions;
        accConversionValue += conversionValue;

        const dailyStats = Array.from(dailyByCampaign.get(campaign.id)?.values() ?? [])
          .sort((a, b) => a.date.localeCompare(b.date));

        campaigns.push({
          id: campaign.id,
          platform: "meta",
          accountId,
          accountName,
          name: campaign.name,
          status: mapStatus(campaign.status),
          objective: mapObjective(campaign.objective),
          budget,
          currencyCode,
          impressions,
          clicks,
          spend,
          conversions,
          conversionValue,
          ctr: impressions > 0 ? clicks / impressions : 0,
          cpc: clicks > 0 ? spend / clicks : 0,
          cpa: conversions > 0 ? spend / conversions : 0,
          roas: spend > 0 ? conversionValue / spend : 0,
          dailyStats,
        });
      }

      accounts.push({
        platform: "meta",
        accountId,
        accountName,
        currencyCode,
        impressions: accImpressions,
        clicks: accClicks,
        spend: accSpend,
        conversions: accConversions,
        conversionValue: accConversionValue,
        ctr: accImpressions > 0 ? accClicks / accImpressions : 0,
        cpc: accClicks > 0 ? accSpend / accClicks : 0,
        cpa: accConversions > 0 ? accSpend / accConversions : 0,
        roas: accSpend > 0 ? accConversionValue / accSpend : 0,
        campaigns,
      });
    } catch (err) {
      console.error(`Error fetching Meta Ads data for account ${accountId}:`, err);
    }
  }

  return accounts;
}
