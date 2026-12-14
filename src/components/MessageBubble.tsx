"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
  User,
  Wand2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ClarificationCard } from "@/components/ClarificationCard";
import { MediaGallery } from "@/components/MediaGallery";
import type {
  AgentAnswerPayload,
  ChatMessage,
  SerializedAgentSnapshot,
} from "@/types/chat";
import { cn } from "cn";

interface MessageBubbleProps {
  message: ChatMessage;
  onRetry?: (message: ChatMessage) => void;
  onCancel?: (responseId: string) => void;
  onSubmitAnswer?: (
    responseId: string,
    inputRequestId: string,
    answer: AgentAnswerPayload
  ) => void;
  onUseAsReference?: (url: string, filename: string) => void;
}

function getPhaseLabel(snapshot?: SerializedAgentSnapshot): string {
  if (!snapshot) return "Connecting to fal Agent...";
  if (snapshot.phase === "queued") return "Queued on fal Agent...";
  if (snapshot.phase === "waiting_for_input") return "Waiting for your input";
  if (snapshot.phase === "cancelling") return "Stopping generation...";

  const activeOp = snapshot.operations.find(
    (op) => op.status === "in_progress" || op.status === "queued"
  );
  if (activeOp) {
    return activeOp.progress?.message
      ? `${activeOp.name}: ${activeOp.progress.message}`
      : `Running ${activeOp.name}...`;
  }

  const activeTool = [...(snapshot.activities ?? [])]
    .reverse()
    .find((act) => act.status === "running");
  if (activeTool) {
    return activeTool.label || "Thinking & orchestrating...";
  }

  return "Planning creative workflow...";
}

export function MessageBubble({
  message,
  onRetry,
  onCancel,
  onSubmitAnswer,
  onUseAsReference,
}: MessageBubbleProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-2xl rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-600/20 via-indigo-600/15 to-[#151726] px-4 py-3.5 shadow-lg shadow-black/20">
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-violet-200/80">
              <User className="size-3" />
              You
            </span>
            {message.mode && message.mode !== "auto" && (
              <Badge
                variant="secondary"
                className="border border-white/10 bg-black/30 text-[10px] uppercase text-zinc-200"
              >
                {message.mode === "video" ? (
                  <Film className="mr-1 size-2.5 text-cyan-400" />
                ) : (
                  <ImageIcon className="mr-1 size-2.5 text-violet-400" />
                )}
                {message.mode}
              </Badge>
            )}
          </div>

          {message.attachments && message.attachments.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-2">
              {message.attachments.map((att) => (
                <div
                  key={att.id}
                  className="overflow-hidden rounded-xl border border-white/15 bg-black/40"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={att.previewUrl || att.url}
                    alt={att.name}
                    className="h-24 w-24 object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          {message.text && (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-100">
              {message.text}
            </p>
          )}
        </div>
      </div>
    );
  }

  const snapshot = message.snapshot;
  const activeError = message.error || snapshot?.error || null;
  const isWaitingForInput =
    snapshot?.phase === "waiting_for_input" &&
    (snapshot.pendingInputs?.length ?? 0) > 0;
  const showProgressCard =
    Boolean(message.isStreaming) && !isWaitingForInput && !activeError;
  const displayText = snapshot?.outputText || message.text;

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-gradient-to-br from-violet-600/30 to-cyan-500/20 text-violet-200 shadow-sm">
        <Sparkles className="size-4" />
      </div>

      <div className="min-w-0 flex-1 rounded-2xl border border-white/[0.08] bg-[#11131b]/95 p-4 shadow-lg shadow-black/20">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-200">
              CreatorAI Agent
            </span>
            {snapshot?.status === "completed" && !message.isStreaming && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <CheckCircle2 className="size-2.5" />
                Completed
              </span>
            )}
            {snapshot?.status === "cancelled" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-500/15 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                Stopped
              </span>
            )}
          </div>

          {message.isStreaming && snapshot?.id && onCancel && (
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() => onCancel(snapshot.id)}
              className="gap-1 text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-100"
            >
              <Square className="size-2.5 fill-current" />
              Stop
            </Button>
          )}
        </div>

        {/* Live Generation Progress Card */}
        {showProgressCard && (
          <div className="mb-3 overflow-hidden rounded-xl border border-violet-500/25 bg-black/35 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Loader2 className="size-4 animate-spin text-violet-400" />
                <span className="text-xs font-medium text-zinc-200">
                  {getPhaseLabel(snapshot)}
                </span>
              </div>
              <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-medium text-violet-300">
                Live
              </span>
            </div>

            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full w-full animate-studio-shimmer rounded-full" />
            </div>

            {snapshot && snapshot.operations.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {snapshot.operations.map((op) => (
                  <div
                    key={op.id}
                    className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="flex items-center gap-2 text-zinc-300">
                      <Wand2 className="size-3 text-cyan-400" />
                      <span className="font-medium">{op.name}</span>
                      {op.progress?.message && (
                        <span className="text-zinc-500">
                          — {op.progress.message}
                        </span>
                      )}
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] capitalize",
                        op.status === "completed"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : op.status === "failed"
                            ? "bg-red-500/15 text-red-300"
                            : "bg-violet-500/15 text-violet-300"
                      )}
                    >
                      {op.status.replace("_", " ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Agent text response */}
        {displayText && (
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
            {displayText}
          </div>
        )}

        {/* Clarifying questions / Approvals */}
        {snapshot?.pendingInputs &&
          snapshot.pendingInputs.length > 0 &&
          onSubmitAnswer && (
            <div className="space-y-2">
              {snapshot.pendingInputs.map((req) => (
                <ClarificationCard
                  key={req.id}
                  responseId={snapshot.id}
                  inputRequest={req}
                  disabled={Boolean(message.isStreaming)}
                  onSubmitAnswer={onSubmitAnswer}
                />
              ))}
            </div>
          )}

        {/* Actual fal generated media */}
        {snapshot?.artifacts && snapshot.artifacts.length > 0 && (
          <MediaGallery
            artifacts={snapshot.artifacts}
            onUseAsReference={onUseAsReference}
          />
        )}

        {/* Error & Retry */}
        {activeError && (
          <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/[0.08] p-3.5">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-400" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-red-300">
                  {activeError.code === "MISSING_FAL_KEY"
                    ? "Server Configuration Required"
                    : "Generation Error"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-red-200/90">
                  {activeError.message}
                </p>
                {onRetry && message.retryPayload && (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => onRetry(message)}
                    className="mt-2.5 gap-1.5 border-red-400/30 bg-red-500/10 text-red-200 hover:bg-red-500/20"
                  >
                    <RotateCcw className="size-3" />
                    Retry Request
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
