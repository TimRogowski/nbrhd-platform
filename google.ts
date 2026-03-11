/**
 * Google Ads API Client
 *
 * Uses the Google Ads API (REST) via the google-ads-api npm package.
 * Docs: https://developers.google.com/google-ads/api/docs/get-started/introduction
 *
 * Required env vars:
 *   GOOGLE_ADS_CLIENT_ID
 *   GOOGLE_ADS_CLIENT_SECRET
 *   GOOGLE_ADS_DEVELOPER_TOKEN
 *   GOOGLE_ADS_REFRESH_TOKEN
 *   GOOGLE_ADS_CUSTOMER_IDS  (comma-separated, no dashes)
 */

import {
  AccountSummary,
  CampaignSummary,
  DailyStats,
  AdStatus,
  CampaignObjective,
} from "./types";

// ─── Config ───────────────────────────────────────────────────────────────────

function getConfig() {
  const clientId = process.env.GOOGLE_ADS_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_ADS_CLIENT_SECRET;
  const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
  const refreshToken = process.env.GOOGLE_ADS_REFRESH_TOKEN;
  const customerIds = process.env.GOOGLE_ADS_CUSTOMER_IDS?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];

  if (!clientId || !clientSecret || !developerToken || !refreshToken) {
    throw new Error("Missing Google Ads environment variables. Check .env.local.");
  }

  return { clientId, clientSecret, developerToken, refreshToken, customerIds };
}

// ─── OAuth token refresh ──────────────────────────────────────────────────────

async function getAccessToken(clientId: string, clientSecret: string, refreshToken: string): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Google OAuth token refresh failed: ${err}`);
  }

  const data = await res.json();
  return data.access_token;
}

// ─── GAQL query helper ────────────────────────────────────────────────────────

async function runGaql(
  customerId: string,
  query: string,
  accessToken: string,
  developerToken: string
): Promise<Record<string, unknown>[]> {
  const url = `https://googleads.googleapis.com/v17/customers/${customerId}/googleAds:searchStream`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "developer-token": developerToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Google Ads GAQL error for customer ${customerId}: ${err}`);
  }

  // searchStream returns newline-delimited JSON arrays
  const text = await res.text();
  const rows: Record<string, unknown>[] = [];

  for (const line of text.split("\n")) {
    if (!line.trim() || line === "[" || line === "]") continue;
    try {
      const parsed = JSON.parse(line.replace(/^,/, ""));
      const results = parsed.results ?? parsed;
      if (Array.isArray(results)) rows.push(...results);
    } catch {
      // skip malformed lines
    }
  }

  return rows;
}

// ─── Type mappers ─────────────────────────────────────────────────────────────

function mapStatus(status: string): AdStatus {
  switch (status?.toLowerCase()) {
    case "enabled": return "enabled";
    case "paused": return "paused";
    case "removed": return "removed";
    default: return "unknown";
  }
}

function mapObjective(type: string): CampaignObjective {
  const t = type?.toLowerCase() ?? "";
  if (t.includes("search")) return "search";
  if (t.includes("display")) return "display";
  if (t.includes("shopping")) return "shopping";
  if (t.includes("video")) return "video";
  return "unknown";
}

function safe(val: unknown): number {
  const n = Number(val);
  return isNaN(n) ? 0 : n;
}

// ─── Main fetch ───────────────────────────────────────────────────────────────

export async function fetchGoogleAdsData(
  startDate: string,
  endDate: string
): Promise<AccountSummary[]> {
  const { clientId, clientSecret, developerToken, refreshToken, customerIds } = getConfig();

  if (customerIds.length === 0) {
    console.warn("GOOGLE_ADS_CUSTOMER_IDS not set — returning empty data");
    return [];
  }

  const accessToken = await getAccessToken(clientId, clientSecret, refreshToken);
  const accounts: AccountSummary[] = [];

  for (const customerId of customerIds) {
    try {
      // ── 1. Fetch account info ────────────────────────────────────────────
      const accountRows = await runGaql(
        customerId,
        `SELECT customer.id, customer.descriptive_name, customer.currency_code
         FROM customer LIMIT 1`,
        accessToken,
        developerToken
      );

      const account = (accountRows[0] as Record<string, Record<string, unknown>>)?.customer ?? {};
      const accountName = String(account.descriptive_name ?? customerId);
      const currencyCode = String(account.currency_code ?? "USD");

      // ── 2. Fetch campaign summary ────────────────────────────────────────
      const campaignRows = await runGaql(
        customerId,
        `SELECT
           campaign.id,
           campaign.name,
           campaign.status,
           campaign.advertising_channel_type,
           campaign.campaign_budget,
           campaign_budget.amount_micros,
           metrics.impressions,
           metrics.clicks,
           metrics.cost_micros,
           metrics.conversions,
           metrics.conversions_value,
           metrics.ctr,
           metrics.average_cpc
         FROM campaign
         WHERE segments.date BETWEEN '${startDate}' AND '${endDate}'
           AND campaign.status != 'REMOVED'`,
        accessToken,
        developerToken
      );

      // ── 3. Fetch daily breakdown ─────────────────────────────────────────
      const dailyRows = await runGaql(
        customerId,
        `SELECT
           campaign.id,
           segments.date,
           metrics.impressions,
           metrics.clicks,
           metrics.cost_micros,
           metrics.conversions,
           metrics.conversions_value
         FROM campaign
         WHERE segments.date BETWEEN '${startDate}' AND '${endDate}'
           AND campaign.status != 'REMOVED'
         ORDER BY segments.date ASC`,
        accessToken,
        developerToken
      );

      // Index daily stats by campaign id → date
      type DailyMap = Map<string, Map<string, DailyStats>>;
      const dailyByCampaign: DailyMap = new Map();

      for (const row of dailyRows as Record<string, Record<string, unknown>>[]) {
        const cid = String(row.campaign?.id ?? "");
        const date = String(row.segments?.date ?? "");
        const metrics = row.metrics ?? {};

        if (!dailyByCampaign.has(cid)) dailyByCampaign.set(cid, new Map());

        const spend = safe(metrics.cost_micros) / 1_000_000;
        const impressions = safe(metrics.impressions);
        const clicks = safe(metrics.clicks);
        const conversions = safe(metrics.conversions);
        const conversionValue = safe(metrics.conversions_value);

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

      // Build campaigns
      const campaigns: CampaignSummary[] = [];
      let accImpressions = 0, accClicks = 0, accSpend = 0,
          accConversions = 0, accConversionValue = 0;

      for (const row of campaignRows as Record<string, Record<string, unknown>>[]) {
        const c = row.campaign ?? {};
        const m = row.metrics ?? {};
        const b = row.campaign_budget ?? {};

        const cid = String(c.id ?? "");
        const spend = safe(m.cost_micros) / 1_000_000;
        const impressions = safe(m.impressions);
        const clicks = safe(m.clicks);
        const conversions = safe(m.conversions);
        const conversionValue = safe(m.conversions_value);

        accImpressions += impressions;
        accClicks += clicks;
        accSpend += spend;
        accConversions += conversions;
        accConversionValue += conversionValue;

        const dailyStats = Array.from(dailyByCampaign.get(cid)?.values() ?? []);

        campaigns.push({
          id: cid,
          platform: "google",
          accountId: customerId,
          accountName,
          name: String(c.name ?? "Unnamed Campaign"),
          status: mapStatus(String(c.status ?? "")),
          objective: mapObjective(String(c.advertising_channel_type ?? "")),
          budget: safe(b.amount_micros) / 1_000_000,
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
        platform: "google",
        accountId: customerId,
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
      console.error(`Error fetching Google Ads data for customer ${customerId}:`, err);
    }
  }

  return accounts;
}
