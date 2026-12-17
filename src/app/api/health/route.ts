import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { isFalKeyConfigured } from "@/lib/fal-server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const denied = await requireAuth(req);
  if (denied) return denied;

  return NextResponse.json({
    ok: true,
    configured: isFalKeyConfigured(),
  });
}
