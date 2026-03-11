# Clerk Auth Setup

## 1. Create a Clerk application

1. Go to https://dashboard.clerk.com and sign up
2. Click **Create application**
3. Name it `nbrhd` — enable **Email** and **Google** sign-in methods
4. Click **Create application**

## 2. Get your API keys

In your Clerk dashboard → **API Keys**:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

Add both to Vercel → your project → **Settings → Environment Variables**.

These are already in `.env.local.example` — copy them across.

## 3. Configure redirect URLs (Vercel only)

In Clerk dashboard → **Paths**, set:
- Sign-in URL: `/sign-in`
- Sign-up URL: `/sign-up`  
- After sign-in: `/dashboard`
- After sign-up: `/dashboard`

In Clerk dashboard → **Allowed redirect URLs**, add your Vercel domain:
```
https://nbrhd-platform.vercel.app
```

## 4. Invite your team (optional)

In Clerk dashboard → **Users** → **Invite** — send email invites to teammates or clients.

## What's protected

| Route | Auth required |
|-------|--------------|
| `/` | ❌ Public |
| `/agents` | ❌ Public |
| `/pricing` | ❌ Public |
| `/sign-in` | ❌ Public |
| `/sign-up` | ❌ Public |
| `/dashboard` | ✅ Must be signed in |
| `/ads` | ✅ Must be signed in |
| `/analytics` | ✅ Must be signed in |
| All `/api/*` routes | ✅ Must be signed in |

## Using auth in your own code

```typescript
// In a Server Component — get current user
import { getCurrentUser } from "@/lib/auth";
const user = await getCurrentUser();
console.log(user?.email); // "tim@nbrhd.com"

// In a Server Component — redirect if not signed in
import { requireAuth } from "@/lib/auth";
await requireAuth(); // automatically redirects to /sign-in

// In an API route — check auth
import { getAuthUser } from "@/lib/auth";
const userId = await getAuthUser(req);
if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
```
