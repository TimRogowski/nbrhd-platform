# Supabase Setup

## 1. Create a Supabase project

1. Go to https://supabase.com and sign up
2. Click **New project**
3. Name it `nbrhd`, choose a region close to your users, set a database password
4. Click **Create new project** — takes ~2 minutes

## 2. Run the schema

1. In your Supabase project → **SQL Editor** → **New query**
2. Open `supabase/migrations/001_initial_schema.sql` from the project zip
3. Paste the entire contents → click **Run**

This creates all tables, indexes, RLS policies, and triggers.

## 3. Get your API keys

In Supabase → **Settings → API**:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...   (safe to expose — RLS protects the data)
SUPABASE_SERVICE_ROLE_KEY=eyJ...       (keep secret — bypasses RLS)
```

Add all three to Vercel → Settings → Environment Variables.

## 4. Set up the Clerk webhook

This automatically creates a Supabase org + seeds demo data whenever a new user signs up.

1. In Clerk Dashboard → **Webhooks** → **Add endpoint**
2. URL: `https://your-domain.vercel.app/api/webhooks/clerk`
3. Events to subscribe: `user.created`, `user.updated`, `user.deleted`
4. Copy the **Signing Secret** (starts with `whsec_...`)
5. Add to Vercel environment variables:
   ```
   CLERK_WEBHOOK_SECRET=whsec_...
   ```

Also add `svix` to your dependencies (used to verify webhook signatures):
```bash
npm install svix
```

## 5. What each table stores

| Table | Purpose |
|-------|---------|
| `organisations` | One row per client/workspace |
| `members` | Links Clerk user IDs to organisations |
| `agent_tasks` | Every task run by SEO, Ads, and Website agents |
| `metrics_snapshots` | Daily KPI data from GA4, Google Ads, Meta |
| `content_pieces` | Blog posts, landing pages, ad copy from agents |
| `agent_conversations` | Chat history with each AI agent |
| `integrations` | OAuth tokens for Google/Meta per org |

## 6. Row Level Security

Every table has RLS enabled. Users can **only see their own organisation's data**.

The `current_org_id()` Postgres function looks up the user's org via their Clerk user ID (passed as a session variable). This means:

- If you have 100 clients, each can only see their own tasks, metrics, and content
- The service role key (used in background jobs) bypasses RLS
- The anon key (used in the browser) always respects RLS

## 7. Adding data manually (for testing)

In Supabase → **Table Editor** → select a table → **Insert row**.

Or use the SQL editor:
```sql
-- Add a task for an org
insert into agent_tasks (organisation_id, agent, title, status)
values ('your-org-uuid', 'SEO', 'Test task', 'queued');
```
