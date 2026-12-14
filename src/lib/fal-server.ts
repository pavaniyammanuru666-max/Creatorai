import {
  createFalClient,
  type FalClient,
} from "@fal-ai/client";
import type {
  CreatorSettings,
  GenerationMode,
  SerializedActivity,
  SerializedAgentSnapshot,
  SerializedArtifact,
  SerializedInputRequest,
  SerializedOperation,
} from "@/types/chat";

type AgentClient = FalClient["agent"];
export type AgentRequest = Parameters<AgentClient["stream"]>[0];
export type AgentResponseView = Awaited<ReturnType<AgentClient["run"]>>;
export type AgentAnswer = Parameters<AgentClient["responses"]["answer"]>[1]["answer"];

type AgentOutputItem = AgentResponseView["output"][number];
type AgentOperation = Extract<AgentOutputItem, { type: "fal.operation" }>;
type AgentActivity = NonNullable<AgentResponseView["fal"]["activities"]>[number];
type AgentInputContent = Extract<
  AgentRequest["input"],
  Array<unknown>
>[number]["content"][number];

export class MissingFalKeyError extends Error {
  readonly code = "MISSING_FAL_KEY";
  constructor() {
    super(
      "FAL_KEY is not configured on the server. Add a fal.ai API key with the AGENT permission preset to .env.local and restart the server."
    );
    this.name = "MissingFalKeyError";
  }
}

export function isFalKeyConfigured(): boolean {
  const key = process.env.FAL_KEY?.trim();
  return Boolean(key && key !== "your_fal_api_key_here");
}

export function getServerFalClient(): FalClient {
  if (!isFalKeyConfigured()) {
    throw new MissingFalKeyError();
  }

  return createFalClient({
    credentials: process.env.FAL_KEY!.trim(),
    retry: {
      maxRetries: 2,
    },
  });
}

function serializeOperation(op: AgentOperation): SerializedOperation {
  return {
    id: op.id,
    type: op.type,
    kind: op.kind,
    name: op.name,
    status: op.status,
    parent_id: op.parent_id,
    artifact_ids: op.artifact_ids,
    error: op.error ? { code: op.error.code, message: op.error.message } : null,
    progress: op.progress,
  };
}

function serializeActivity(activity: AgentActivity): SerializedActivity {
  return {
    id: activity.id,
    turn_id: activity.turn_id,
    label: activity.label,
    status: activity.status,
    started_at: activity.started_at,
    ended_at: activity.ended_at,
    duration_ms: activity.duration_ms,
    kind: activity.kind,
    node: activity.kind === "tool" ? activity.node : undefined,
    name: activity.kind === "tool" ? activity.name : undefined,
    content: activity.kind === "reasoning" ? activity.content : undefined,
  };
}

/**
 * Serializes an AgentResponseView into a plain JSON object.
 * Explicit extraction is required because AgentResponseView exposes
 * output_text, artifacts, final_artifacts, and pending_inputs via
 * non-enumerable getters.
 */
export function serializeAgentView(
  view: AgentResponseView
): SerializedAgentSnapshot {
  const operations = view.output
    .filter((item): item is AgentOperation => item.type === "fal.operation")
    .map(serializeOperation);

  const artifacts: SerializedArtifact[] = view.artifacts.map((artifact) => ({
    id: artifact.id,
    type: artifact.type,
    kind: artifact.kind,
    media_type: artifact.media_type,
    revision: artifact.revision,
    produced_by: artifact.produced_by,
    files: artifact.files?.map((file) => ({
      role: file.role,
      url: file.url,
      mime_type: file.mime_type,
      url_expires_at: file.url_expires_at ?? null,
    })),
    metadata: artifact.metadata as Record<string, unknown> | undefined,
  }));

  const pendingInputs: SerializedInputRequest[] = view.pending_inputs.map(
    (req) => {
      if (req.kind === "clarification") {
        return {
          id: req.id,
          type: req.type,
          status: req.status,
          prompt: req.prompt,
          expires_at: req.expires_at,
          kind: "clarification",
          questions: req.questions,
        };
      }
      return {
        id: req.id,
        type: req.type,
        status: req.status,
        prompt: req.prompt,
        expires_at: req.expires_at,
        kind: "approval",
        target: req.target,
        accepted_answers: req.accepted_answers,
      };
    }
  );

  return {
    id: view.id,
    conversationId: view.fal.conversation_id,
    status: view.status,
    phase: view.fal.phase,
    sequenceNumber: view.fal.sequence_number,
    outputText: view.output_text,
    operations,
    artifacts,
    finalArtifactIds: view.fal.final_artifact_ids,
    pendingInputs,
    activities: (view.fal.activities ?? []).map(serializeActivity),
    error: view.error
      ? { code: view.error.code, message: view.error.message }
      : null,
    usage: view.usage,
  };
}

export function buildAgentRequest(params: {
  prompt: string;
  mode: GenerationMode;
  conversationId?: string;
  imageUrls?: string[];
  settings?: Partial<CreatorSettings>;
}): AgentRequest {
  const { prompt, mode, conversationId, imageUrls = [], settings } = params;

  let effectivePrompt = prompt.trim();
  if (mode === "image") {
    effectivePrompt = `${effectivePrompt}\n\n[Studio preference: Generate an image output.]`;
  } else if (mode === "video") {
    effectivePrompt = `${effectivePrompt}\n\n[Studio preference: Generate a video output.]`;
  }

  let input: AgentRequest["input"];
  if (imageUrls.length > 0) {
    const content: AgentInputContent[] = [
      ...imageUrls.map(
        (url): AgentInputContent => ({
          type: "input_image",
          image_url: url,
        })
      ),
      {
        type: "input_text",
        text: effectivePrompt,
      },
    ];
    input = [{ role: "user", content }];
  } else {
    input = effectivePrompt;
  }

  const preferences: NonNullable<
    NonNullable<AgentRequest["fal"]>["generation_settings_overrides"]
  >["preferences"] = {};

  if (settings?.aspectRatio && settings.aspectRatio !== "auto") {
    preferences.aspect_ratio = settings.aspectRatio;
  }
  if (settings?.resolution && settings.resolution !== "auto") {
    preferences.resolution = settings.resolution;
  }
  if (settings?.videoDuration && settings.videoDuration !== "auto") {
    preferences.duration = Number(settings.videoDuration);
  }
  if (typeof settings?.generateAudio === "boolean") {
    preferences.generate_audio = settings.generateAudio;
  }

  const hasPreferences = Object.keys(preferences).length > 0;
  const falOptions: NonNullable<AgentRequest["fal"]> = {
    ...(settings?.askOnAmbiguity !== false ? { on_ambiguity: "ask" } : {}),
    ...(hasPreferences
      ? {
          generation_settings_overrides: {
            preferences,
          },
        }
      : {}),
  };

  return {
    input,
    ...(conversationId ? { conversation: conversationId } : {}),
    ...(Object.keys(falOptions).length > 0 ? { fal: falOptions } : {}),
  };
}

export function normalizeServerError(err: unknown): {
  code: string;
  message: string;
  status: number;
} {
  if (err instanceof MissingFalKeyError) {
    return {
      code: err.code,
      message: err.message,
      status: 503,
    };
  }

  if (err && typeof err === "object" && "name" in err) {
    const errObj = err as {
      name?: string;
      message?: string;
      status?: number;
      cause?: unknown;
      body?: { detail?: string; error?: { message?: string } };
    };
    if (errObj.name === "AgentRequestError") {
      const causeObj = errObj.cause as
        | { message?: string; body?: { detail?: string; error?: { message?: string } } }
        | undefined;
      const upstreamMessage =
        causeObj?.body?.error?.message ||
        causeObj?.body?.detail ||
        (errObj.cause instanceof Error ? errObj.cause.message : errObj.message);
      const status = errObj.status ?? 502;
      if (status === 401 || status === 403) {
        return {
          code: "UNAUTHORIZED",
          message:
            upstreamMessage ||
            "Authentication with fal.ai failed. Verify your FAL_KEY has the AGENT permission preset and active credits.",
          status,
        };
      }
      return {
        code: "AGENT_REQUEST_ERROR",
        message: upstreamMessage || "Failed to communicate with fal Agent.",
        status,
      };
    }
    if (errObj.name === "AgentProtocolError") {
      return {
        code: "AGENT_PROTOCOL_ERROR",
        message: errObj.message || "Protocol error from fal Agent.",
        status: 502,
      };
    }
    if (typeof errObj.status === "number" && errObj.body) {
      const upstreamMessage =
        errObj.body.error?.message || errObj.body.detail || errObj.message;
      return {
        code: errObj.status === 401 || errObj.status === 403 ? "UNAUTHORIZED" : "FAL_API_ERROR",
        message: upstreamMessage || "fal.ai API request failed.",
        status: errObj.status,
      };
    }
  }

  if (err instanceof Error) {
    return {
      code: "INTERNAL_ERROR",
      message: err.message,
      status: 500,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: "An unexpected error occurred.",
    status: 500,
  };
}

export function createSseStream(
  producer: (emit: (payload: unknown) => void) => Promise<void>,
  signal?: AbortSignal
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (payload: unknown) => {
        if (signal?.aborted) return;
        const line = `data: ${JSON.stringify(payload)}\n\n`;
        controller.enqueue(encoder.encode(line));
      };

      try {
        await producer(emit);
      } catch (err) {
        const normalized = normalizeServerError(err);
        emit({
          type: "error",
          error: {
            code: normalized.code,
            message: normalized.message,
          },
        });
      } finally {
        try {
          controller.close();
        } catch {
          // Stream may already be closed by client abort
        }
      }
    },
  });
}

export const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
} as const;
