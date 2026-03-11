-- ─────────────────────────────────────────────────────────────────────────────
-- nbrhd. Platform — Supabase Schema
-- Run this in: Supabase Dashboard → SQL Editor → New query
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ─── ORGANISATIONS ────────────────────────────────────────────────────────────
-- Each paying client is an organisation. Users belong to one org.

create table if not exists organisations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text unique not null,           -- e.g. "acme-roofing"
  plan        text not null default 'starter' check (plan in ('starter', 'growth', 'scale')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ─── MEMBERS ──────────────────────────────────────────────────────────────────
-- Links Clerk user IDs to organisations

create table if not exists members (
  id              uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  clerk_user_id   text not null unique,        -- Clerk's userId
  email           text not null,
  full_name       text,
  role            text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at      timestamptz not null default now()
);

create index if not exists members_org_idx on members(organisation_id);
create index if not exists members_clerk_idx on members(clerk_user_id);

-- ─── AGENT TASKS ──────────────────────────────────────────────────────────────

create table if not exists agent_tasks (
  id              uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  agent           text not null check (agent in ('SEO', 'Ads', 'Website')),
  title           text not null,
  description     text,
  status          text not null default 'queued'
                    check (status in ('running', 'complete', 'queued', 'failed')),
  progress        integer not null default 0 check (progress between 0 and 100),
  result          text,
  metadata        jsonb,                       -- flexible extra data per task type
  started_at      timestamptz,
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists tasks_org_idx      on agent_tasks(organisation_id);
create index if not exists tasks_status_idx   on agent_tasks(status);
create index if not exists tasks_agent_idx    on agent_tasks(agent);
create index if not exists tasks_created_idx  on agent_tasks(created_at desc);

-- ─── METRICS SNAPSHOTS ────────────────────────────────────────────────────────
-- Daily snapshot of all KPIs — written by background jobs

create table if not exists metrics_snapshots (
  id              uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  date            date not null,
  source          text not null check (source in ('google_ads', 'meta_ads', 'ga4', 'search_console')),

  -- Core metrics (nulls allowed — not every source has every metric)
  sessions        integer,
  users           integer,
  new_users       integer,
  pageviews       integer,
  bounce_rate     numeric(5,4),
  avg_session_dur numeric(8,2),   -- seconds
  conversions     integer,
  conversion_rate numeric(5,4),

  -- Ads metrics
  impressions     bigint,
  clicks          integer,
  spend           numeric(10,2),
  conversion_value numeric(10,2),
  roas            numeric(6,3),
  ctr             numeric(5,4),
  cpc             numeric(8,2),
  cpa             numeric(8,2),

  raw             jsonb,           -- full raw response from the source API
  created_at      timestamptz not null default now(),

  unique (organisation_id, date, source)
);

create index if not exists metrics_org_date_idx on metrics_snapshots(organisation_id, date desc);
create index if not exists metrics_source_idx   on metrics_snapshots(source);

-- ─── CONTENT PIECES ───────────────────────────────────────────────────────────
-- Blog posts, landing pages, ad copy created by the SEO / Website agents

create table if not exists content_pieces (
  id              uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  task_id         uuid references agent_tasks(id) on delete set null,
  type            text not null check (type in ('blog_post', 'landing_page', 'ad_copy', 'email', 'social')),
  title           text not null,
  slug            text,
  body            text,                        -- full content (markdown or HTML)
  meta_description text,
  target_keywords text[],
  status          text not null default 'draft'
                    check (status in ('draft', 'review', 'published', 'archived')),
  published_at    timestamptz,
  word_count      integer generated always as (
                    array_length(string_to_array(trim(body), ' '), 1)
                  ) stored,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists content_org_idx    on content_pieces(organisation_id);
create index if not exists content_type_idx   on content_pieces(type);
create index if not exists content_status_idx on content_pieces(status);

-- ─── AGENT CHAT HISTORY ───────────────────────────────────────────────────────

create table if not exists agent_conversations (
  id              uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  clerk_user_id   text not null,
  agent           text not null check (agent in ('seo', 'ads', 'website')),
  messages        jsonb not null default '[]',  -- array of {role, content, timestamp}
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists conv_org_idx  on agent_conversations(organisation_id);
create index if not exists conv_user_idx on agent_conversations(clerk_user_id);

-- ─── INTEGRATIONS ─────────────────────────────────────────────────────────────
-- Stores encrypted OAuth tokens for Google/Meta per organisation

create table if not exists integrations (
  id              uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  platform        text not null check (platform in ('google_ads', 'meta_ads', 'ga4', 'search_console')),
  status          text not null default 'connected' check (status in ('connected', 'disconnected', 'error')),
  account_id      text,                        -- platform account identifier
  account_name    text,
  access_token    text,                        -- encrypted in production
  refresh_token   text,
  token_expires_at timestamptz,
  metadata        jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (organisation_id, platform)
);

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────────────────────
-- Ensures users can only see their own organisation's data

alter table organisations         enable row level security;
alter table members               enable row level security;
alter table agent_tasks           enable row level security;
alter table metrics_snapshots     enable row level security;
alter table content_pieces        enable row level security;
alter table agent_conversations   enable row level security;
alter table integrations          enable row level security;

-- Helper function: get the organisation_id for the current Clerk user
-- Called as current_org_id() in RLS policies
create or replace function current_org_id()
returns uuid
language sql
stable
as $$
  select organisation_id
  from members
  where clerk_user_id = current_setting('app.clerk_user_id', true)
  limit 1;
$$;

-- Organisations: members can read their own org
create policy "members read own org"
  on organisations for select
  using (id = current_org_id());

-- Members: see members of own org
create policy "members read own org members"
  on members for select
  using (organisation_id = current_org_id());

-- Agent tasks: full CRUD within own org
create policy "tasks select own org"  on agent_tasks for select  using (organisation_id = current_org_id());
create policy "tasks insert own org"  on agent_tasks for insert  with check (organisation_id = current_org_id());
create policy "tasks update own org"  on agent_tasks for update  using (organisation_id = current_org_id());
create policy "tasks delete own org"  on agent_tasks for delete  using (organisation_id = current_org_id());

-- Metrics: read-only for members, service role writes
create policy "metrics select own org"
  on metrics_snapshots for select
  using (organisation_id = current_org_id());

-- Content pieces: full CRUD
create policy "content select own org" on content_pieces for select  using (organisation_id = current_org_id());
create policy "content insert own org" on content_pieces for insert  with check (organisation_id = current_org_id());
create policy "content update own org" on content_pieces for update  using (organisation_id = current_org_id());
create policy "content delete own org" on content_pieces for delete  using (organisation_id = current_org_id());

-- Conversations: own user only
create policy "conv select own"
  on agent_conversations for select
  using (clerk_user_id = current_setting('app.clerk_user_id', true));
create policy "conv insert own"
  on agent_conversations for insert
  with check (clerk_user_id = current_setting('app.clerk_user_id', true));
create policy "conv update own"
  on agent_conversations for update
  using (clerk_user_id = current_setting('app.clerk_user_id', true));

-- Integrations: org members can read, only service role writes
create policy "integrations select own org"
  on integrations for select
  using (organisation_id = current_org_id());

-- ─── UPDATED_AT TRIGGERS ─────────────────────────────────────────────────────

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at_organisations   before update on organisations         for each row execute function set_updated_at();
create trigger set_updated_at_tasks           before update on agent_tasks           for each row execute function set_updated_at();
create trigger set_updated_at_content         before update on content_pieces        for each row execute function set_updated_at();
create trigger set_updated_at_conversations   before update on agent_conversations   for each row execute function set_updated_at();
create trigger set_updated_at_integrations    before update on integrations          for each row execute function set_updated_at();

-- ─── SEED: demo organisation ──────────────────────────────────────────────────
-- Uncomment to seed a demo org for testing

-- insert into organisations (name, slug, plan) values ('Nbrhd Demo', 'nbrhd-demo', 'growth');
