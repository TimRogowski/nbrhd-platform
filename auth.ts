/**
 * Auth helpers for server components and API routes.
 *
 * Usage in a Server Component:
 *   import { requireAuth } from "@/lib/auth";
 *   const { userId } = await requireAuth();
 *
 * Usage in an API route:
 *   import { getAuthUser } from "@/lib/auth";
 *   const user = await getAuthUser(req);
 *   if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
 */

import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

// ─── Server component: get current user or redirect ──────────────────────────

export async function requireAuth() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  return { userId };
}

// ─── Server component: get full user object ───────────────────────────────────

export async function getCurrentUser() {
  const user = await currentUser();
  if (!user) return null;
  return {
    id: user.id,
    email: user.emailAddresses[0]?.emailAddress ?? "",
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
    imageUrl: user.imageUrl,
    fullName: [user.firstName, user.lastName].filter(Boolean).join(" ") || "User",
  };
}

// ─── API route: verify auth, return userId or null ───────────────────────────

export async function getAuthUser() {
  const { userId } = await auth();
  return userId ?? null;
}
