/**
 * Google Analytics 4 Data API Client
 *
 * Uses the GA4 Data API (REST) v1beta with a service account.
 * Docs: https://developers.google.com/analytics/devguides/reporting/data/v1
 *
 * Required env vars:
 *   GA4_PROPERTY_ID      — numeric property ID (no "properties/" prefix)
 *   GA4_CLIENT_EMAIL     — service account email
 *   GA4_PRIVATE_KEY      — service account private key (replace \n with actual newlines)
 */

import {
  GA4Overview,
  DailySessionData,
  ChannelBreakdown,
  TopPage,
  TopSource,
} from "./types";

const GA4_BASE = "https://analyticsdata.googleapis.com/v1beta";

// ─── Config ───────────────────────────────────────────────────────────────────

function getConfig() {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const clientEmail = process.env.GA4_CLIENT_EMAIL;
  const privateKey = process.env.GA4_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!propertyId || !clientEmail || !privateKey) {
    throw new Error("Missing GA4 environment variables. Check .env.local.");
  }

  return { propertyId, clientEmail, privateKey };
}

// ─── JWT / OAuth ──────────────────────────────────────────────────────────────

async function getServiceAccountToken(clientEmail: string, privateKey: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const claim = {
    iss: clientEmail,
    scope: "https://www.googleapis.com/auth/analytics.readonly",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  // Build JWT
  const header = btoa(JSON.stringify({ alg: "RS256", typ: "JWT" }))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const payload = btoa(JSON.stringify(claim))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const signingInput = `${header}.${payload}`;

  // Sign with RS256 using Web Crypto
  const pemBody = privateKey
    .replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "")
    .replace(/\s/g, "");

  const keyData = Buffer.from(pemBody, "base64");
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    keyData,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    Buffer.from(signingInput)
  );

  const sigB64 = Buffer.from(signature).toString("base64")
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");

  const jwt = `${signingInput}.${sigB64}`;

  // Exchange JWT for access token
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`GA4 auth failed: ${await tokenRes.text()}`);
  }

  const tokenData = await tokenRes.json();
  return tokenData.access_token;
}

// ─── Query helper ─────────────────────────────────────────────────────────────

interface GA4ReportRequest {
  dateRanges: Array<{ startDate: string; endDate: string }>;
  dimensions?: Array<{ name: string }>;
  metrics: Array<{ name: string }>;
  orderBys?: Array<{ dimension?: { dimensionName: string; orderType?: string }; metric?: { metricName: string }; desc?: boolean }>;
  limit?: number;
}

interface GA4Row {
  dimensionValues?: Array<{ value: string }>;
  metricValues: Array<{ value: string }>;
}

async function runReport(
  propertyId: string,
  token: string,
  request: GA4ReportRequest
): Promise<GA4Row[]> {
  const url = `${GA4_BASE}/properties/${propertyId}:runReport`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    throw new Error(`GA4 report error: ${await res.text()}`);
  }

  const data = await res.json();
  return data.rows ?? [];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function safe(val: string | undefined): number {
  const n = parseFloat(val ?? "0");
  return isNaN(n) ? 0 : n;
}

function getDateRange(days: number): { start: string; end: string; prevStart: string; prevEnd: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);
  const prevEnd = new Date(start);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - days);

  const fmt = (d: Date) => d.toISOString().split("T")[0];
  return { start: fmt(start), end: fmt(end), prevStart: fmt(prevStart), prevEnd: fmt(prevEnd) };
}

// ─── Main fetch ───────────────────────────────────────────────────────────────

export async function fetchGA4Data(days = 30): Promise<GA4Overview> {
  const { propertyId, clientEmail, privateKey } = getConfig();
  const token = await getServiceAccountToken(clientEmail, privateKey);
  const { start, end, prevStart, prevEnd } = getDateRange(days);

  // ── 1. Summary metrics (current + previous period) ────────────────────
  const summaryRows = await runReport(propertyId, token, {
    dateRanges: [
      { startDate: start, endDate: end },
      { startDate: prevStart, endDate: prevEnd },
    ],
    metrics: [
      { name: "sessions" },
      { name: "totalUsers" },
      { name: "newUsers" },
      { name: "screenPageViews" },
      { name: "bounceRate" },
      { name: "averageSessionDuration" },
      { name: "conversions" },
      { name: "sessionConversionRate" },
    ],
  });

  const cur = summaryRows.find((r) => r.dimensionValues?.[0]?.value === "date_range_0")
    ?? summaryRows[0];
  const prev = summaryRows.find((r) => r.dimensionValues?.[0]?.value === "date_range_1")
    ?? summaryRows[1];

  const curMetrics = cur?.metricValues ?? [];
  const prevMetrics = prev?.metricValues ?? [];

  const pctDelta = (c: number, p: number) => p > 0 ? ((c - p) / p) * 100 : 0;

  const sessions = safe(curMetrics[0]?.value);
  const users = safe(curMetrics[1]?.value);
  const newUsers = safe(curMetrics[2]?.value);
  const pageviews = safe(curMetrics[3]?.value);
  const bounceRate = safe(curMetrics[4]?.value);
  const avgSessionDuration = safe(curMetrics[5]?.value);
  const conversions = safe(curMetrics[6]?.value);
  const conversionRate = safe(curMetrics[7]?.value);

  const prevSessions = safe(prevMetrics[0]?.value);
  const prevUsers = safe(prevMetrics[1]?.value);
  const prevConversions = safe(prevMetrics[6]?.value);
  const prevBounceRate = safe(prevMetrics[4]?.value);

  // ── 2. Daily breakdown ────────────────────────────────────────────────
  const dailyRows = await runReport(propertyId, token, {
    dateRanges: [{ startDate: start, endDate: end }],
    dimensions: [{ name: "date" }],
    metrics: [
      { name: "sessions" }, { name: "totalUsers" }, { name: "newUsers" },
      { name: "bounceRate" }, { name: "averageSessionDuration" },
      { name: "screenPageViews" }, { name: "conversions" }, { name: "sessionConversionRate" },
    ],
    orderBys: [{ dimension: { dimensionName: "date" } }],
  });

  const dailyData: DailySessionData[] = dailyRows.map((r) => {
    const raw = r.dimensionValues?.[0]?.value ?? "";
    const date = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
    const m = r.metricValues;
    return {
      date,
      sessions: safe(m[0]?.value),
      users: safe(m[1]?.value),
      newUsers: safe(m[2]?.value),
      bounceRate: safe(m[3]?.value),
      avgSessionDuration: safe(m[4]?.value),
      pageviews: safe(m[5]?.value),
      conversions: safe(m[6]?.value),
      conversionRate: safe(m[7]?.value),
    };
  });

  // ── 3. Channel breakdown ──────────────────────────────────────────────
  const channelRows = await runReport(propertyId, token, {
    dateRanges: [{ startDate: start, endDate: end }],
    dimensions: [{ name: "sessionDefaultChannelGroup" }],
    metrics: [
      { name: "sessions" }, { name: "totalUsers" }, { name: "conversions" },
      { name: "sessionConversionRate" }, { name: "bounceRate" }, { name: "averageSessionDuration" },
    ],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit: 10,
  });

  const channels: ChannelBreakdown[] = channelRows.map((r) => ({
    channel: r.dimensionValues?.[0]?.value ?? "Unknown",
    sessions: safe(r.metricValues[0]?.value),
    users: safe(r.metricValues[1]?.value),
    conversions: safe(r.metricValues[2]?.value),
    conversionRate: safe(r.metricValues[3]?.value),
    bounceRate: safe(r.metricValues[4]?.value),
    avgSessionDuration: safe(r.metricValues[5]?.value),
  }));

  // ── 4. Top pages ──────────────────────────────────────────────────────
  const pageRows = await runReport(propertyId, token, {
    dateRanges: [{ startDate: start, endDate: end }],
    dimensions: [{ name: "pagePath" }, { name: "pageTitle" }],
    metrics: [
      { name: "screenPageViews" }, { name: "sessions" },
      { name: "averageSessionDuration" }, { name: "bounceRate" },
      { name: "exitRate" },
    ],
    orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
    limit: 15,
  });

  const topPages: TopPage[] = pageRows.map((r) => ({
    pagePath: r.dimensionValues?.[0]?.value ?? "/",
    pageTitle: r.dimensionValues?.[1]?.value ?? "Unknown",
    pageviews: safe(r.metricValues[0]?.value),
    uniquePageviews: safe(r.metricValues[1]?.value),
    avgTimeOnPage: safe(r.metricValues[2]?.value),
    bounceRate: safe(r.metricValues[3]?.value),
    exitRate: safe(r.metricValues[4]?.value),
  }));

  // ── 5. Top sources ────────────────────────────────────────────────────
  const sourceRows = await runReport(propertyId, token, {
    dateRanges: [{ startDate: start, endDate: end }],
    dimensions: [{ name: "sessionSource" }, { name: "sessionMedium" }],
    metrics: [
      { name: "sessions" }, { name: "totalUsers" },
      { name: "conversions" }, { name: "sessionConversionRate" },
    ],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit: 10,
  });

  const topSources: TopSource[] = sourceRows.map((r) => ({
    source: r.dimensionValues?.[0]?.value ?? "(direct)",
    medium: r.dimensionValues?.[1]?.value ?? "(none)",
    sessions: safe(r.metricValues[0]?.value),
    users: safe(r.metricValues[1]?.value),
    conversions: safe(r.metricValues[2]?.value),
    conversionRate: safe(r.metricValues[3]?.value),
  }));

  return {
    dateRange: { start, end },
    propertyId,
    lastUpdated: new Date().toISOString(),
    sessions, users, newUsers, pageviews,
    bounceRate, avgSessionDuration, conversions, conversionRate,
    sessionsDelta: pctDelta(sessions, prevSessions),
    usersDelta: pctDelta(users, prevUsers),
    conversionsDelta: pctDelta(conversions, prevConversions),
    bounceRateDelta: pctDelta(bounceRate, prevBounceRate),
    dailyData, channels, topPages, topSources,
  };
}
