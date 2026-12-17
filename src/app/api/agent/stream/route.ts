import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  buildAgentRequest,
  createSseStream,
  getServerFalClient,
  normalizeServerError,
  serializeAgentView,
  SSE_HEADERS,
} from "@/lib/fal-server";
import type { CreatorSettings, GenerationMode } from "@/types/chat";

export const runtime = "nodejs";
export const maxDuration = 300;

interface StreamRequestBody {
  prompt?: unknown;
  mode?: unknown;
  conversationId?: unknown;
  imageUrls?: unknown;
  settings?: Partial<CreatorSettings>;
}

const VALID_MODES = new Set<GenerationMode>(["auto", "image", "video"]);

export async function POST(req: Request) {
  const denied = await requireAuth(req);
  if (denied) return denied;

  let body: StreamRequestBody;
  try {
    body = (await req.json()) as StreamRequestBody;
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_JSON", message: "Invalid JSON request body." } },
      { status: 400 }
    );
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const mode: GenerationMode =
    typeof body.mode === "string" && VALID_MODES.has(body.mode as GenerationMode)
      ? (body.mode as GenerationMode)
      : "auto";
  const conversationId =
    typeof body.conversationId === "string" && body.conversationId.trim()
      ? body.conversationId.trim()
      : undefined;
  const imageUrls = Array.isArray(body.imageUrls)
    ? body.imageUrls.filter((u): u is string => typeof u === "string" && u.startsWith("https://"))
    : [];

  if (!prompt && imageUrls.length === 0) {
    return NextResponse.json(
      {
        error: {
          code: "EMPTY_PROMPT",
          message: "Please enter a prompt or attach a reference image.",
        },
      },
      { status: 400 }
    );
  }

  let fal;
  try {
    fal = getServerFalClient();
  } catch (err) {
    const normalized = normalizeServerError(err);
    return NextResponse.json(
      { error: { code: normalized.code, message: normalized.message } },
      { status: normalized.status }
    );
  }

  const agentRequest = buildAgentRequest({
    prompt: prompt || "Edit or transform this attached reference image.",
    mode,
    conversationId,
    imageUrls,
    settings: body.settings,
  });

  const stream = createSseStream(async (emit) => {
    for await (const view of fal.agent.stream(agentRequest, {
      signal: req.signal,
    })) {
      emit({
        type: "snapshot",
        snapshot: serializeAgentView(view),
      });
    }
    emit({ type: "done" });
  }, req.signal);

  return new Response(stream, { headers: SSE_HEADERS });
}
