"use client";

import React, { useState } from "react";
import { Check, HelpCircle, Send, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AgentAnswerPayload, SerializedInputRequest } from "@/types/chat";
import { cn } from "cn";

interface ClarificationCardProps {
  responseId: string;
  inputRequest: SerializedInputRequest;
  disabled?: boolean;
  onSubmitAnswer: (
    responseId: string,
    inputRequestId: string,
    answer: AgentAnswerPayload
  ) => void;
}

export function ClarificationCard({
  responseId,
  inputRequest,
  disabled = false,
  onSubmitAnswer,
}: ClarificationCardProps) {
  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string[]>
  >({});
  const [customTexts, setCustomTexts] = useState<Record<string, string>>({});

  if (inputRequest.status !== "pending") {
    return null;
  }

  if (inputRequest.kind === "approval") {
    return (
      <div className="mt-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg bg-amber-500/15 p-2 text-amber-300">
            <ShieldCheck className="size-4" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Approval Needed
            </p>
            <p className="mt-1 text-sm text-zinc-200">{inputRequest.prompt}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={disabled}
                onClick={() =>
                  onSubmitAnswer(responseId, inputRequest.id, {
                    kind: "approval",
                    decision: "approve",
                  })
                }
                className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-500"
              >
                <Check className="size-3.5" />
                Approve &amp; Continue
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={() =>
                  onSubmitAnswer(responseId, inputRequest.id, {
                    kind: "approval",
                    decision: "reject",
                  })
                }
                className="gap-1.5 border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-red-500/15 hover:text-red-300"
              >
                <X className="size-3.5" />
                Decline
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const toggleOption = (
    questionId: string,
    optionId: string,
    multiple: boolean
  ) => {
    setSelectedOptions((prev) => {
      const current = prev[questionId] ?? [];
      if (multiple) {
        const exists = current.includes(optionId);
        return {
          ...prev,
          [questionId]: exists
            ? current.filter((id) => id !== optionId)
            : [...current, optionId],
        };
      }
      return {
        ...prev,
        [questionId]: current.includes(optionId) ? [] : [optionId],
      };
    });
  };

  const canSubmit = inputRequest.questions.every((q) => {
    const picked = (selectedOptions[q.id] ?? []).length > 0;
    const typed = Boolean(customTexts[q.id]?.trim());
    return picked || typed;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || disabled) return;

    onSubmitAnswer(responseId, inputRequest.id, {
      kind: "answers",
      answers: inputRequest.questions.map((q) => ({
        question_id: q.id,
        selected_option_ids: selectedOptions[q.id] ?? [],
        ...(customTexts[q.id]?.trim()
          ? { text: customTexts[q.id].trim() }
          : {}),
      })),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 rounded-2xl border border-violet-500/30 bg-violet-500/[0.06] p-4"
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-300">
        <HelpCircle className="size-4" />
        Clarifying Questions
      </div>
      {inputRequest.prompt && (
        <p className="mt-1.5 text-sm text-zinc-200">{inputRequest.prompt}</p>
      )}

      <div className="mt-3 space-y-4">
        {inputRequest.questions.map((question) => {
          const currentSelected = selectedOptions[question.id] ?? [];

          return (
            <div
              key={question.id}
              className="rounded-xl border border-white/[0.07] bg-black/25 p-3.5"
            >
              <p className="text-sm font-medium text-zinc-100">
                {question.text}
              </p>
              {question.multiple && (
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  Select one or more options
                </p>
              )}

              {question.options.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {question.options.map((opt) => {
                    const isSelected = currentSelected.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          toggleOption(question.id, opt.id, question.multiple)
                        }
                        className={cn(
                          "group flex flex-col items-start rounded-xl border px-3 py-2 text-left text-xs transition-all",
                          isSelected
                            ? "border-violet-400 bg-violet-500/20 text-white shadow-sm shadow-violet-950/50"
                            : "border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-white/20 hover:bg-white/[0.06]"
                        )}
                      >
                        <span className="font-medium">{opt.label}</span>
                        {opt.description && (
                          <span className="mt-0.5 text-[11px] text-zinc-400">
                            {opt.description}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {question.allow_text && (
                <input
                  type="text"
                  disabled={disabled}
                  value={customTexts[question.id] ?? ""}
                  onChange={(e) =>
                    setCustomTexts((prev) => ({
                      ...prev,
                      [question.id]: e.target.value,
                    }))
                  }
                  placeholder="Or type your own preference..."
                  className="mt-2.5 w-full rounded-lg border border-white/[0.1] bg-black/40 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-violet-400 focus:outline-none"
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3.5 flex justify-end">
        <Button
          type="submit"
          size="sm"
          disabled={!canSubmit || disabled}
          className="gap-1.5 rounded-lg bg-violet-600 text-white hover:bg-violet-500"
        >
          <Send className="size-3.5" />
          Submit &amp; Generate
        </Button>
      </div>
    </form>
  );
}
