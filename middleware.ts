import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// ─── Define which routes require authentication ───────────────────────────────
const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/ads(.*)",
  "/analytics(.*)",
  "/api/ads(.*)",
  "/api/analytics(.*)",
  "/api/tasks(.*)",
  "/api/metrics(.*)",
  "/api/chat(.*)",
  "/content(.*)",
  "/api/content(.*)",
  // Note: /api/webhooks/* is intentionally NOT protected — Clerk calls it directly
]);

// ─── Public routes (no login needed) ─────────────────────────────────────────
// / landing, /agents, /pricing, /sign-in, /sign-up — all public by default

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    // Redirect to sign-in if not authenticated
    await auth.protect();
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Run middleware on all routes except static files and Next internals
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
