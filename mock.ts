import { GA4Overview, DailySessionData, ChannelBreakdown, TopPage, TopSource } from "./types";

function getDateRange(days: number) {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);
  const fmt = (d: Date) => d.toISOString().split("T")[0];
  return { start: fmt(start), end: fmt(end) };
}

function rand(min: number, max: number) {
  return Math.round(min + Math.random() * (max - min));
}

export function getMockGA4Data(days = 30): GA4Overview {
  const { start, end } = getDateRange(days);

  // Generate daily data with realistic growth trend
  const dailyData: DailySessionData[] = [];
  let baselineUsers = 1100;

  for (let i = days; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const date = d.toISOString().split("T")[0];
    const isWeekend = [0, 6].includes(d.getDay());
    const multiplier = isWeekend ? 0.65 : 1 + (days - i) / days * 0.3;

    baselineUsers = Math.max(800, baselineUsers * (0.97 + Math.random() * 0.06));
    const sessions = Math.round(baselineUsers * multiplier * (0.92 + Math.random() * 0.16));
    const users = Math.round(sessions * 0.82);
    const newUsers = Math.round(users * (0.45 + Math.random() * 0.15));
    const pageviews = Math.round(sessions * (2.8 + Math.random() * 1.2));
    const conversions = Math.round(sessions * (0.028 + Math.random() * 0.012));

    dailyData.push({
      date,
      sessions,
      users,
      newUsers,
      pageviews,
      conversions,
      bounceRate: 0.38 + Math.random() * 0.1,
      avgSessionDuration: rand(95, 180),
      conversionRate: conversions / sessions,
    });
  }

  const totals = dailyData.reduce(
    (acc, d) => ({
      sessions: acc.sessions + d.sessions,
      users: acc.users + d.users,
      newUsers: acc.newUsers + d.newUsers,
      pageviews: acc.pageviews + d.pageviews,
      conversions: acc.conversions + d.conversions,
    }),
    { sessions: 0, users: 0, newUsers: 0, pageviews: 0, conversions: 0 }
  );

  const channels: ChannelBreakdown[] = [
    { channel: "Organic Search", sessions: Math.round(totals.sessions * 0.38), users: 0, conversions: 0, conversionRate: 0.034, bounceRate: 0.36, avgSessionDuration: 148 },
    { channel: "Direct",        sessions: Math.round(totals.sessions * 0.22), users: 0, conversions: 0, conversionRate: 0.041, bounceRate: 0.32, avgSessionDuration: 162 },
    { channel: "Paid Search",   sessions: Math.round(totals.sessions * 0.18), users: 0, conversions: 0, conversionRate: 0.052, bounceRate: 0.41, avgSessionDuration: 115 },
    { channel: "Social",        sessions: Math.round(totals.sessions * 0.12), users: 0, conversions: 0, conversionRate: 0.018, bounceRate: 0.54, avgSessionDuration: 78 },
    { channel: "Email",         sessions: Math.round(totals.sessions * 0.06), users: 0, conversions: 0, conversionRate: 0.062, bounceRate: 0.28, avgSessionDuration: 195 },
    { channel: "Referral",      sessions: Math.round(totals.sessions * 0.04), users: 0, conversions: 0, conversionRate: 0.029, bounceRate: 0.45, avgSessionDuration: 103 },
  ].map((c) => ({
    ...c,
    users: Math.round(c.sessions * 0.84),
    conversions: Math.round(c.sessions * c.conversionRate),
  }));

  const topPages: TopPage[] = [
    { pagePath: "/", pageTitle: "Home — nbrhd.", pageviews: rand(8000, 12000), uniquePageviews: rand(5000, 8000), avgTimeOnPage: rand(45, 90), bounceRate: 0.42, exitRate: 0.28 },
    { pagePath: "/services/roofing", pageTitle: "Roofing Services", pageviews: rand(3200, 5000), uniquePageviews: rand(2000, 3500), avgTimeOnPage: rand(120, 200), bounceRate: 0.31, exitRate: 0.22 },
    { pagePath: "/blog/best-roofing-materials", pageTitle: "Best Roofing Materials 2025", pageviews: rand(2800, 4200), uniquePageviews: rand(1800, 3000), avgTimeOnPage: rand(180, 280), bounceRate: 0.28, exitRate: 0.35 },
    { pagePath: "/contact", pageTitle: "Contact Us", pageviews: rand(1800, 2800), uniquePageviews: rand(1400, 2200), avgTimeOnPage: rand(60, 120), bounceRate: 0.22, exitRate: 0.45 },
    { pagePath: "/about", pageTitle: "About Us", pageviews: rand(1200, 2000), uniquePageviews: rand(900, 1600), avgTimeOnPage: rand(80, 140), bounceRate: 0.38, exitRate: 0.32 },
    { pagePath: "/blog/flat-roof-vs-pitched", pageTitle: "Flat Roof vs Pitched Roof", pageviews: rand(1000, 1800), uniquePageviews: rand(800, 1400), avgTimeOnPage: rand(160, 240), bounceRate: 0.26, exitRate: 0.38 },
    { pagePath: "/get-quote", pageTitle: "Get a Quote", pageviews: rand(900, 1500), uniquePageviews: rand(700, 1200), avgTimeOnPage: rand(90, 160), bounceRate: 0.18, exitRate: 0.35 },
  ];

  const topSources: TopSource[] = [
    { source: "google", medium: "organic", sessions: Math.round(totals.sessions * 0.36), users: 0, conversions: 0, conversionRate: 0.034 },
    { source: "(direct)", medium: "(none)", sessions: Math.round(totals.sessions * 0.22), users: 0, conversions: 0, conversionRate: 0.041 },
    { source: "google", medium: "cpc", sessions: Math.round(totals.sessions * 0.14), users: 0, conversions: 0, conversionRate: 0.052 },
    { source: "facebook", medium: "cpc", sessions: Math.round(totals.sessions * 0.09), users: 0, conversions: 0, conversionRate: 0.021 },
    { source: "newsletter", medium: "email", sessions: Math.round(totals.sessions * 0.06), users: 0, conversions: 0, conversionRate: 0.062 },
    { source: "linkedin", medium: "social", sessions: Math.round(totals.sessions * 0.04), users: 0, conversions: 0, conversionRate: 0.018 },
    { source: "bing", medium: "organic", sessions: Math.round(totals.sessions * 0.03), users: 0, conversions: 0, conversionRate: 0.028 },
  ].map((s) => ({
    ...s,
    users: Math.round(s.sessions * 0.85),
    conversions: Math.round(s.sessions * s.conversionRate),
  }));

  const avgBounce = dailyData.reduce((s, d) => s + d.bounceRate, 0) / dailyData.length;
  const avgDuration = dailyData.reduce((s, d) => s + d.avgSessionDuration, 0) / dailyData.length;

  return {
    dateRange: { start, end },
    propertyId: "demo-property",
    propertyName: "Nbrhd Demo Site",
    lastUpdated: new Date().toISOString(),
    ...totals,
    bounceRate: avgBounce,
    avgSessionDuration: avgDuration,
    conversionRate: totals.conversions / totals.sessions,
    sessionsDelta: 23.4,
    usersDelta: 18.7,
    conversionsDelta: 41.2,
    bounceRateDelta: -4.8,
    dailyData,
    channels,
    topPages,
    topSources,
  };
}
