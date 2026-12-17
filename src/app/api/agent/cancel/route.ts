import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  getServerFalClient,
  normalizeServerError,
  serializeAgentView,
} from "@/lib/fal-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const denied = await requireAuth(req);
  if (denied) return denied;

  let body: { responseId?: unknown };
  try {
    body = (await req.json()) as { responseId?: unknown };
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_JSON", message: "Invalid JSON request body." } },
      { status: 400 }
    );
  }

  const responseId =
    typeof body.responseId === "string" ? body.responseId.trim() : "";

  if (!responseId) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "responseId is required." } },
      { status: 400 }
    );
  }

  try {
    const fal = getServerFalClient();
    const cancelled = await fal.agent.responses.cancel(responseId);
    return NextResponse.json({
      snapshot: serializeAgentView(cancelled),
    });
  } catch (err) {
    const normalized = normalizeServerError(err);
    return NextResponse.json(
      { error: { code: normalized.code, message: normalized.message } },
      { status: normalized.status }
    );
  }
}
