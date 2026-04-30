import { NextRequest, NextResponse } from "next/server";
import {
  buildCookie,
  getAdminPassword,
  REMEMBER_DAYS,
  SESSION_HOURS,
  signToken,
} from "@/lib/auth";

// POST /api/auth/login  body: { password, remember }
export async function POST(req: NextRequest) {
  let body: { password?: string; remember?: boolean } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "无效请求" }, { status: 400 });
  }

  const expected = getAdminPassword();
  if (!expected) {
    return NextResponse.json(
      { error: "未配置 ADMIN_PASSWORD" },
      { status: 500 }
    );
  }

  if (typeof body.password !== "string" || body.password !== expected) {
    return NextResponse.json({ error: "密码错误" }, { status: 401 });
  }

  const maxAgeSeconds = body.remember
    ? REMEMBER_DAYS * 24 * 60 * 60
    : SESSION_HOURS * 60 * 60;
  const expiresAtMs = Date.now() + maxAgeSeconds * 1000;

  const token = await signToken(expiresAtMs);
  const res = NextResponse.json({ ok: true, expiresAt: expiresAtMs });
  res.headers.set("Set-Cookie", buildCookie(token, maxAgeSeconds));
  return res;
}
