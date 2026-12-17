import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  type AgentAnswer,
  createSseStream,
  getServerFalClient,
  normalizeServerError,
  serializeAgentView,
  SSE_HEADERS,
} from "@/lib/fal-server";

export const runtime = "nodejs";
export const maxDuration = 300;

interface AnswerRequestBody {
  responseId?: unknown;
  inputRequestId?: unknown;
  answer?: unknown;
}

export async function POST(req: Request) {
  const denied = await requireAuth(req);
  if (denied) return denied;

  let body: AnswerRequestBody;
  try {
    body = (await req.json()) as AnswerRequestBody;
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_JSON", message: "Invalid JSON request body." } },
      { status: 400 }
    );
  }

  const responseId =
    typeof body.responseId === "string" ? body.responseId.trim() : "";
  const inputRequestId =
    typeof body.inputRequestId === "string" ? body.inputRequestId.trim() : "";
  const answer = body.answer as AgentAnswer | undefined;

  if (!responseId || !inputRequestId || !answer || typeof answer !== "object") {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_ANSWER",
          message: "responseId, inputRequestId, and answer are required.",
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

  const stream = createSseStream(async (emit) => {
    const initial = await fal.agent.responses.answer(
      responseId,
      {
        input_request_id: inputRequestId,
        answer,
      },
      { signal: req.signal }
    );

    emit({
      type: "snapshot",
      snapshot: serializeAgentView(initial),
    });

    for await (const view of fal.agent.responses.stream(responseId, {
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
