/**
 * Organisation & Member DB Queries
 */

import { getSupabaseServer, getSupabaseAdmin } from "./client";
import { auth } from "@clerk/nextjs/server";

// ─── Get current user's organisation ─────────────────────────────────────────

export async function getCurrentOrg() {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("members")
    .select("organisation_id, role, organisations(id, name, slug, plan)")
    .eq("clerk_user_id", userId)
    .single();

  if (error || !data) return null;
  return {
    orgId: data.organisation_id,
    role: data.role,
    org: Array.isArray(data.organisations) ? data.organisations[0] : data.organisations,
  };
}

// ─── Create organisation + first member (called on first sign-up) ─────────────

export async function createOrgForUser({
  clerkUserId,
  email,
  fullName,
  orgName,
}: {
  clerkUserId: string;
  email: string;
  fullName?: string;
  orgName: string;
}) {
  const admin = getSupabaseAdmin();

  // Generate slug from org name
  const slug = orgName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 50);

  const uniqueSlug = `${slug}-${Date.now().toString(36)}`;

  // Create org
  const { data: org, error: orgError } = await admin
    .from("organisations")
    .insert({ name: orgName, slug: uniqueSlug, plan: "starter" })
    .select()
    .single();

  if (orgError || !org) throw new Error(`Failed to create org: ${orgError?.message}`);

  // Create member
  const { error: memberError } = await admin.from("members").insert({
    organisation_id: org.id,
    clerk_user_id: clerkUserId,
    email,
    full_name: fullName,
    role: "owner",
  });

  if (memberError) throw new Error(`Failed to create member: ${memberError.message}`);

  return org;
}

// ─── Ensure member exists (idempotent — call on every sign-in) ───────────────

export async function ensureMember({
  clerkUserId,
  email,
  fullName,
}: {
  clerkUserId: string;
  email: string;
  fullName?: string;
}) {
  const admin = getSupabaseAdmin();

  const { data: existing } = await admin
    .from("members")
    .select("id, organisation_id")
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle();

  if (existing) return existing;

  // No org yet — create a default one named after the user
  return createOrgForUser({
    clerkUserId,
    email,
    fullName,
    orgName: fullName ? `${fullName}'s Workspace` : "My Workspace",
  });
}

// ─── Get org members ──────────────────────────────────────────────────────────

export async function getOrgMembers(orgId: string) {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase
    .from("members")
    .select("id, clerk_user_id, email, full_name, role, created_at")
    .eq("organisation_id", orgId)
    .order("created_at");

  if (error) throw error;
  return data ?? [];
}
