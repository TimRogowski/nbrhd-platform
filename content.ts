/**
 * Content Pieces DB Queries
 * Blog posts, landing pages, ad copy created by agents.
 */

import { getSupabaseServer } from "./client";
import { getCurrentOrg } from "./organisations";

export type ContentType = "blog_post" | "landing_page" | "ad_copy" | "email" | "social";
export type ContentStatus = "draft" | "review" | "published" | "archived";

// ─── List content ─────────────────────────────────────────────────────────────

export async function getContentPieces({
  type,
  status,
  limit = 20,
}: {
  type?: ContentType;
  status?: ContentStatus;
  limit?: number;
} = {}) {
  const ctx = await getCurrentOrg();
  if (!ctx) return [];

  const supabase = await getSupabaseServer();
  let query = supabase
    .from("content_pieces")
    .select("id, type, title, slug, status, target_keywords, word_count, published_at, created_at, updated_at")
    .eq("organisation_id", ctx.orgId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (type) query = query.eq("type", type);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

// ─── Get single content piece ─────────────────────────────────────────────────

export async function getContentPiece(id: string) {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("content_pieces")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

// ─── Create content piece ─────────────────────────────────────────────────────

export async function createContentPiece({
  type,
  title,
  body,
  targetKeywords,
  taskId,
  metaDescription,
}: {
  type: ContentType;
  title: string;
  body?: string;
  targetKeywords?: string[];
  taskId?: string;
  metaDescription?: string;
}) {
  const ctx = await getCurrentOrg();
  if (!ctx) throw new Error("No organisation found");

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 100);

  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("content_pieces")
    .insert({
      organisation_id: ctx.orgId,
      type,
      title,
      slug,
      body,
      target_keywords: targetKeywords,
      meta_description: metaDescription,
      task_id: taskId,
      status: "draft",
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ─── Update content status ────────────────────────────────────────────────────

export async function updateContentStatus(id: string, status: ContentStatus) {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("content_pieces")
    .update({
      status,
      ...(status === "published" ? { published_at: new Date().toISOString() } : {}),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}
