import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "OK",
    message: "Material Database API is running (Next.js + Prisma + SQLite)",
    timestamp: new Date().toISOString(),
  });
}
