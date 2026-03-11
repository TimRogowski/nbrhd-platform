/**
 * AI Ads Recommendations
 *
 * Uses Claude to analyse campaign performance and generate
 * prioritised recommendations for the Ads Agent.
 */

import Anthropic from "@anthropic-ai/sdk";
import { AdsSummary, AdRecommendation, CampaignSummary } from "./types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Rule-based quick wins (no AI needed) ─────────────────────────────────────

export function getRuleBasedRecommendations(summary: AdsSummary): AdRecommendation[] {
  const recs: AdRecommendation[] = [];

  for (const account of summary.accounts) {
    for (const campaign of account.campaigns) {
      // Low CTR — ad copy problem
      if (campaign.impressions > 5000 && campaign.ctr < 0.01 && campaign.status === "enabled") {
        recs.push({
          campaignId: campaign.id,
          campaignName: campaign.name,
          platform: campaign.platform,
          type: "copy_test",
          priority: "high",
          reasoning: `CTR is ${(campaign.ctr * 100).toFixed(2)}% — well below the ${campaign.platform === "google" ? "3-5%" : "1-2%"} benchmark. Ad copy likely needs refreshing.`,
          estimatedImpact: "15–30% CTR improvement with new creative",
        });
      }

      // High CPA — scale back or pause
      if (campaign.conversions > 10 && campaign.cpa > 150 && campaign.status === "enabled") {
        recs.push({
          campaignId: campaign.id,
          campaignName: campaign.name,
          platform: campaign.platform,
          type: "budget_decrease",
          priority: "high",
          reasoning: `CPA of £${campaign.cpa.toFixed(2)} is likely above target. Reducing budget until optimisation levers are applied.`,
          estimatedImpact: "Reduce wasted spend while improving conversion rate",
        });
      }

      // Strong ROAS — scale up
      if (campaign.roas > 5 && campaign.spend > 500 && campaign.status === "enabled") {
        recs.push({
          campaignId: campaign.id,
          campaignName: campaign.name,
          platform: campaign.platform,
          type: "scale",
          priority: "medium",
          reasoning: `ROAS of ${campaign.roas.toFixed(1)}× is excellent. Increasing budget by 20–30% should maintain efficiency while growing revenue.`,
          estimatedImpact: `+${Math.round(campaign.spend * 0.25).toLocaleString()} spend → ~£${Math.round(campaign.spend * 0.25 * campaign.roas).toLocaleString()} additional revenue`,
        });
      }

      // Paused campaign with historically good performance
      if (campaign.status === "paused" && campaign.roas > 3) {
        recs.push({
          campaignId: campaign.id,
          campaignName: campaign.name,
          platform: campaign.platform,
          type: "scale",
          priority: "medium",
          reasoning: `This campaign was paused but historically achieved ${campaign.roas.toFixed(1)}× ROAS. Worth reactivating with refreshed creative.`,
          estimatedImpact: "Recover lost conversions from a proven campaign",
        });
      }
    }
  }

  // Deduplicate and sort by priority
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  return recs
    .filter((r, i, arr) => arr.findIndex((x) => x.campaignId === r.campaignId && x.type === r.type) === i)
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    .slice(0, 8);
}

// ─── AI-powered deep analysis ─────────────────────────────────────────────────

export async function getAIRecommendations(summary: AdsSummary): Promise<string> {
  const topCampaigns = summary.accounts
    .flatMap((a) => a.campaigns)
    .sort((a, b) => b.spend - a.spend)
    .slice(0, 8);

  const campaignData = topCampaigns.map((c: CampaignSummary) => ({
    name: c.name,
    platform: c.platform,
    status: c.status,
    spend: `£${c.spend.toFixed(2)}`,
    roas: c.roas.toFixed(2),
    ctr: `${(c.ctr * 100).toFixed(2)}%`,
    cpc: `£${c.cpc.toFixed(2)}`,
    cpa: `£${c.cpa.toFixed(2)}`,
    conversions: c.conversions,
  }));

  const prompt = `You are the Nbrhd Paid Ads Agent. Analyse this campaign performance data and provide a concise executive summary with 3–5 specific, actionable recommendations.

Campaign Data (last 30 days):
${JSON.stringify(campaignData, null, 2)}

Overall Totals:
- Total Spend: £${summary.totals.spend.toFixed(2)}
- Total ROAS: ${summary.totals.roas.toFixed(2)}×
- Total Conversions: ${summary.totals.conversions}
- Average CPA: £${summary.totals.cpa.toFixed(2)}

Provide:
1. A 2-sentence executive summary of overall performance
2. Top 3–5 specific recommendations with the campaign name, what to do, and why
3. One "watch out" — a risk or trend to monitor

Be specific, use the actual numbers, and focus on actions that will move the needle in the next 7–14 days.`;

  const message = await client.messages.create({
    model: "claude-opus-4-5",
    max_tokens: 600,
    messages: [{ role: "user", content: prompt }],
  });

  return (message.content[0] as { text: string }).text;
}
