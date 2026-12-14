import { NextResponse } from "next/server";
import { isFalKeyConfigured } from "@/lib/fal-server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    ok: true,
    configured: isFalKeyConfigured(),
  });
}
