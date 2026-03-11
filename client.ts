/**
 * Supabase Client Instances
 *
 * Three clients for three contexts:
 *  - createBrowserClient()  — React components (respects RLS via anon key)
 *  - createServerClient()   — Server Components & API routes (uses Clerk JWT for RLS)
 *  - createAdminClient()    — Background jobs only (bypasses RLS, service role key)
 */

import { createClient } from "@supabase/supabase-js";
import { auth } from "@clerk/nextjs/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// ─── Types ────────────────────────────────────────────────────────────────────

export type Database = {
  public: {
    Tables: {
      organisations: {
        Row: { id: string; name: string; slug: string; plan: string; created_at: string; updated_at: string };
        Insert: Omit<{ id?: string; name: string; slug: string; plan?: string; created_at?: string; updated_at?: string }, never>;
        Update: Partial<{ name: string; slug: string; plan: string }>;
      };
      members: {
        Row: { id: string; organisation_id: string; clerk_user_id: string; email: string; full_name: string | null; role: string; created_at: string };
        Insert: { organisation_id: string; clerk_user_id: string; email: string; full_name?: string; role?: string };
        Update: Partial<{ full_name: string; role: string }>;
      };
      agent_tasks: {
        Row: {
          id: string; organisation_id: string; agent: string; title: string;
          description: string | null; status: string; progress: number;
          result: string | null; metadata: Record<string, unknown> | null;
          started_at: string | null; completed_at: string | null;
          created_at: string; updated_at: string;
        };
        Insert: {
          organisation_id: string; agent: string; title: string;
          description?: string; status?: string; progress?: number;
          result?: string; metadata?: Record<string, unknown>;
          started_at?: string;
        };
        Update: Partial<{ status: string; progress: number; result: string; completed_at: string; started_at: string }>;
      };
      metrics_snapshots: {
        Row: {
          id: string; organisation_id: string; date: string; source: string;
          sessions: number | null; users: number | null; new_users: number | null;
          pageviews: number | null; bounce_rate: number | null; avg_session_dur: number | null;
          conversions: number | null; conversion_rate: number | null;
          impressions: number | null; clicks: number | null; spend: number | null;
          conversion_value: number | null; roas: number | null; ctr: number | null;
          cpc: number | null; cpa: number | null; raw: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["metrics_snapshots"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["metrics_snapshots"]["Row"]>;
      };
      content_pieces: {
        Row: {
          id: string; organisation_id: string; task_id: string | null; type: string;
          title: string; slug: string | null; body: string | null;
          meta_description: string | null; target_keywords: string[] | null;
          status: string; published_at: string | null; word_count: number | null;
          created_at: string; updated_at: string;
        };
        Insert: {
          organisation_id: string; type: string; title: string;
          slug?: string; body?: string; meta_description?: string;
          target_keywords?: string[]; status?: string; task_id?: string;
        };
        Update: Partial<{ title: string; slug: string; body: string; status: string; published_at: string }>;
      };
      agent_conversations: {
        Row: {
          id: string; organisation_id: string; clerk_user_id: string;
          agent: string; messages: Array<{ role: string; content: string; timestamp: string }>;
          created_at: string; updated_at: string;
        };
        Insert: {
          organisation_id: string; clerk_user_id: string; agent: string;
          messages?: Array<{ role: string; content: string; timestamp: string }>;
        };
        Update: Partial<{ messages: Array<{ role: string; content: string; timestamp: string }> }>;
      };
      integrations: {
        Row: {
          id: string; organisation_id: string; platform: string; status: string;
          account_id: string | null; account_name: string | null;
          access_token: string | null; refresh_token: string | null;
          token_expires_at: string | null; metadata: Record<string, unknown> | null;
          created_at: string; updated_at: string;
        };
        Insert: {
          organisation_id: string; platform: string; status?: string;
          account_id?: string; account_name?: string;
        };
        Update: Partial<{ status: string; access_token: string; refresh_token: string; token_expires_at: string }>;
      };
    };
  };
};

// ─── Browser client (client components) ──────────────────────────────────────

let browserClient: ReturnType<typeof createClient<Database>> | null = null;

export function getSupabaseBrowser() {
  if (!browserClient) {
    browserClient = createClient<Database>(supabaseUrl, supabaseAnonKey);
  }
  return browserClient;
}

// ─── Server client (server components + API routes) ───────────────────────────
// Sets the Clerk userId as a Postgres session variable so RLS policies work.

export async function getSupabaseServer() {
  const { userId } = await auth();

  const client = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        // Pass Clerk userId so current_org_id() RLS function can look it up
        "x-clerk-user-id": userId ?? "",
      },
    },
    db: {
      schema: "public",
    },
  });

  // Set session variable for RLS policies that use current_setting()
  if (userId) {
    await client.rpc("set_config", {
      setting_name: "app.clerk_user_id",
      setting_value: userId,
      is_local: true,
    }).maybeSingle();
  }

  return client;
}

// ─── Admin client (background jobs / server-to-server only) ──────────────────
// WARNING: bypasses all RLS. Only use in server-side background jobs.

export function getSupabaseAdmin() {
  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });
}
