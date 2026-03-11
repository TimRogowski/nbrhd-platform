# nbrhd. AI Marketing Platform

An AI-powered marketing agents platform — SEO, Paid Ads and Website agents that work autonomously for your clients.

Built with **Next.js 14**, **TypeScript**, **Tailwind CSS**, and **Claude (Anthropic)**.

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and add your keys:

```
ANTHROPIC_API_KEY=sk-ant-...      # Required — powers the AI agents
NEXTAUTH_SECRET=...               # Required — run: openssl rand -base64 32
```

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Project Structure

```
nbrhd-platform/
├── app/
│   ├── page.tsx                  # Landing page
│   ├── agents/page.tsx           # Agents page
│   ├── dashboard/page.tsx        # Dashboard
│   ├── pricing/page.tsx          # Pricing
│   └── api/
│       ├── chat/route.ts         # Claude streaming API (SEO, Ads, Website agents)
│       ├── tasks/route.ts        # Agent task queue (GET + POST)
│       └── metrics/route.ts      # Performance metrics API
├── components/
│   ├── layout/
│   │   ├── Nav.tsx
│   │   ├── Footer.tsx
│   │   └── HeroSection.tsx
│   ├── agents/
│   │   ├── AgentsSection.tsx
│   │   └── AgentDemo.tsx         # Live streaming chat with Claude agents
│   ├── dashboard/
│   │   ├── DashboardShell.tsx    # Full dashboard with live polling
│   │   └── DashboardPreview.tsx  # Landing page preview
│   └── ui/
│       ├── PricingSection.tsx
│       └── TestimonialsSection.tsx
└── .env.local.example
```

---

## Connecting Real Data

### Replace mock data with live sources:

**Google Analytics 4**
```bash
npm install @google-analytics/data
```
Update `app/api/metrics/route.ts` with GA4 Data API calls.

**Google Search Console**
Use the Search Console API to pull avg. position and impressions.

**Google Ads**
```bash
npm install google-ads-api
```
Fetch ROAS, spend, CTR from your Google Ads account.

**Meta Ads**
Use the Meta Marketing API to pull campaign performance.

---

## Adding a Database (Recommended: Supabase)

```bash
npm install @supabase/supabase-js
```

1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Create an `agent_tasks` table:

```sql
create table agent_tasks (
  id uuid primary key default gen_random_uuid(),
  agent text not null,
  title text not null,
  description text,
  status text default 'queued',
  progress int default 0,
  result text,
  created_at timestamptz default now(),
  completed_at timestamptz
);
```

3. Update `app/api/tasks/route.ts` to use Supabase queries instead of mock data.

---

## Adding Auth (Recommended: Clerk or NextAuth)

**Clerk (easiest)**
```bash
npm install @clerk/nextjs
```

**NextAuth with Google**
Already configured in package.json. Add Google OAuth credentials to `.env.local`.

---

## Deployment

### Vercel (recommended)
```bash
npm install -g vercel
vercel deploy
```

Set environment variables in Vercel dashboard.

### Self-hosted
```bash
npm run build
npm start
```

---

## Design System

| Token | Value |
|-------|-------|
| Navy | `#0B1120` |
| Navy Mid | `#111827` |
| Navy Light | `#1a2640` |
| Cream | `#F5F0E8` |
| Gold | `#C9A84C` |
| Font | Georgia, serif |

---

## Roadmap

- [ ] Real auth with Clerk/NextAuth
- [ ] Supabase task queue
- [ ] Background job runner (BullMQ) for actual agent execution
- [ ] Google Analytics integration
- [ ] Google Ads integration
- [ ] Meta Ads integration
- [ ] Email notifications on task completion
- [ ] Client portal with white-labelling
- [ ] Stripe billing integration
