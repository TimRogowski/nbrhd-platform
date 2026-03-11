/**
 * Metrics DB Queries
 * Reads from metrics_snapshots — written by background sync jobs.
 */

import { getSupabaseServer } from "./client";
import { getCurrentOrg } from "./organisations";

export type MetricSource = "google_ads" | "meta_ads" | "ga4" | "search_console";

// ─── Get date range snapshots ─────────────────────────────────────────────────

export async function getMetricsSnapshots({
  source,
  days = 30,
}: {
  source?: MetricSource;
  days?: number;
}) {
  const ctx = await getCurrentOrg();
  if (!ctx) return [];

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  const startStr = startDate.toISOString().split("T")[0];

  const supabase = await getSupabaseServer();
  let query = supabase
    .from("metrics_snapshots")
    .select("*")
    .eq("organisation_id", ctx.orgId)
    .gte("date", startStr)
    .order("date", { ascending: false });

  if (source) query = query.eq("source", source);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

// ─── Get aggregated totals for a period ──────────────────────────────────────

export async function getMetricsTotals({ days = 30 }: { days?: number } = {}) {
  const snapshots = await getMetricsSnapshots({ days });

  const sum = (key: string) =>
    snapshots.reduce((acc, s) => acc + (Number((s as Record<string, unknown>)[key]) || 0), 0);

  const avg = (key: string) => {
    const vals = snapshots.map((s) => Number((s as Record<string, unknown>)[key]) || 0).filter((v) => v > 0);
    return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  };

  const ga4 = snapshots.filter((s) => s.source === "ga4");
  const googleAds = snapshots.filter((s) => s.source === "google_ads");
  const metaAds = snapshots.filter((s) => s.source === "meta_ads");

  const ga4Sum = (key: string) => ga4.reduce((acc, s) => acc + (Number((s as Record<string, unknown>)[key]) || 0), 0);
  const adsSum = (key: string) =>
    [...googleAds, ...metaAds].reduce((acc, s) => acc + (Number((s as Record<string, unknown>)[key]) || 0), 0);

  return {
    // GA4
    sessions: ga4Sum("sessions"),
    users: ga4Sum("users"),
    newUsers: ga4Sum("new_users"),
    pageviews: ga4Sum("pageviews"),
    conversions: ga4Sum("conversions"),
    bounceRate: avg("bounce_rate"),
    avgSessionDuration: avg("avg_session_dur"),
    conversionRate: avg("conversion_rate"),

    // Ads
    adSpend: adsSum("spend"),
    adConversions: adsSum("conversions"),
    adConversionValue: adsSum("conversion_value"),
    adImpressions: adsSum("impressions"),
    adClicks: adsSum("clicks"),
    roas: adsSum("spend") > 0 ? adsSum("conversion_value") / adsSum("spend") : 0,
    cpa: adsSum("conversions") > 0 ? adsSum("spend") / adsSum("conversions") : 0,
    ctr: adsSum("impressions") > 0 ? adsSum("clicks") / adsSum("impressions") : 0,
  };
}

// ─── Upsert a daily snapshot (called by sync jobs) ───────────────────────────

export async function upsertMetricsSnapshot(
  orgId: string,
  date: string,
  source: MetricSource,
  metrics: Record<string, number | null>
) {
  const { getSupabaseAdmin } = await import("./client");
  const admin = getSupabaseAdmin();

  const { error } = await admin
    .from("metrics_snapshots")
    .upsert(
      { organisation_id: orgId, date, source, ...metrics },
      { onConflict: "organisation_id,date,source" }
    );

  if (error) throw error;
}
