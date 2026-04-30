import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, verifyToken } from "@/lib/auth";

// Protect /admin pages and write API routes. Read APIs (GET) remain public.
export const config = {
  matcher: [
    "/admin/:path*",
    "/api/categories/:path*",
    "/api/materials/:path*",
    "/api/upload",
    "/api/export",
  ],
};

const READ_ONLY = new Set(["GET", "HEAD", "OPTIONS"]);

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");

  // Allow read-only API requests through.
  if (isApi && READ_ONLY.has(req.method)) return NextResponse.next();

  const token = req.cookies.get(AUTH_COOKIE)?.value;
  const ok = await verifyToken(token).catch(() => false);
  if (ok) return NextResponse.next();

  if (isApi) {
    return NextResponse.json({ error: "未授权 / Unauthorized" }, { status: 401 });
  }

  // For /admin pages, let the page itself render the login form.
  // (We avoid a redirect loop by rewriting nothing; the page handles auth state via /api/auth/session.)
  return NextResponse.next();
}
