/**
 * Agent Tasks DB Queries
 * Replaces the mock data in /api/tasks/route.ts
 */

import { getSupabaseServer, getSupabaseAdmin } from "./client";
import { getCurrentOrg } from "./organisations";

export type TaskStatus = "running" | "complete" | "queued" | "failed";
export type AgentType = "SEO" | "Ads" | "Website";

export interface AgentTask {
  id: string;
  organisation_id: string;
  agent: AgentType;
  title: string;
  description?: string | null;
  status: TaskStatus;
  progress: number;
  result?: string | null;
  metadata?: Record<string, unknown> | null;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

// ─── List tasks for current org ───────────────────────────────────────────────

export async function getTasks({
  agent,
  status,
  limit = 50,
}: {
  agent?: AgentType;
  status?: TaskStatus;
  limit?: number;
} = {}) {
  const ctx = await getCurrentOrg();
  if (!ctx) return [];

  const supabase = await getSupabaseServer();
  let query = supabase
    .from("agent_tasks")
    .select("*")
    .eq("organisation_id", ctx.orgId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (agent) query = query.eq("agent", agent);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as AgentTask[];
}

// ─── Get task counts ──────────────────────────────────────────────────────────

export async function getTaskCounts() {
  const ctx = await getCurrentOrg();
  if (!ctx) return { total: 0, running: 0, complete: 0, queued: 0, failed: 0 };

  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("agent_tasks")
    .select("status")
    .eq("organisation_id", ctx.orgId);

  if (error) throw error;
  const rows = data ?? [];

  return {
    total: rows.length,
    running: rows.filter((r) => r.status === "running").length,
    complete: rows.filter((r) => r.status === "complete").length,
    queued: rows.filter((r) => r.status === "queued").length,
    failed: rows.filter((r) => r.status === "failed").length,
  };
}

// ─── Create task ──────────────────────────────────────────────────────────────

export async function createTask({
  agent,
  title,
  description,
  metadata,
}: {
  agent: AgentType;
  title: string;
  description?: string;
  metadata?: Record<string, unknown>;
}) {
  const ctx = await getCurrentOrg();
  if (!ctx) throw new Error("No organisation found");

  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("agent_tasks")
    .insert({
      organisation_id: ctx.orgId,
      agent,
      title,
      description,
      metadata,
      status: "queued",
      progress: 0,
    })
    .select()
    .single();

  if (error) throw error;
  return data as AgentTask;
}

// ─── Update task (used by background job runner) ──────────────────────────────

export async function updateTask(
  taskId: string,
  updates: Partial<Pick<AgentTask, "status" | "progress" | "result" | "started_at" | "completed_at">>
) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("agent_tasks")
    .update(updates)
    .eq("id", taskId)
    .select()
    .single();

  if (error) throw error;
  return data as AgentTask;
}

// ─── Delete task ──────────────────────────────────────────────────────────────

export async function deleteTask(taskId: string) {
  const supabase = await getSupabaseServer();
  const { error } = await supabase
    .from("agent_tasks")
    .delete()
    .eq("id", taskId);

  if (error) throw error;
}

// ─── Seed demo tasks (called once on first org creation) ─────────────────────

export async function seedDemoTasks(orgId: string) {
  const admin = getSupabaseAdmin();

  const demoTasks = [
    { agent: "SEO" as AgentType, title: "Keyword cluster analysis for target niche", status: "complete" as TaskStatus, progress: 100, result: "Identified 8 keyword clusters across 240 seed keywords. Top opportunity: 'commercial roofing Manchester' (1,200 monthly searches, KD 32)." },
    { agent: "SEO" as AgentType, title: "Publish 3 long-form blog posts to CMS", status: "complete" as TaskStatus, progress: 100, result: "3 articles published. Total word count: 8,400. Estimated monthly traffic: 1,200 sessions." },
    { agent: "Ads" as AgentType, title: "A/B test copy for Google Search campaign", status: "complete" as TaskStatus, progress: 100, result: "6 ad variants created and submitted. Estimated launch within 24h pending review." },
    { agent: "Ads" as AgentType, title: "Pause underperforming Meta ad sets (CTR < 0.8%)", status: "complete" as TaskStatus, progress: 100, result: "Paused 4 ad sets. Freed up £340/day in budget. Redirected to Residential Leads campaign." },
    { agent: "Website" as AgentType, title: "CRO audit of homepage hero section", status: "running" as TaskStatus, progress: 34 },
    { agent: "SEO" as AgentType, title: "Technical crawl & fix broken internal links", status: "queued" as TaskStatus, progress: 0 },
    { agent: "Website" as AgentType, title: "Generate optimised landing page for EOFY campaign", status: "queued" as TaskStatus, progress: 0 },
  ];

  const { error } = await admin.from("agent_tasks").insert(
    demoTasks.map((t) => ({ ...t, organisation_id: orgId }))
  );

  if (error) console.error("Failed to seed demo tasks:", error);
}
