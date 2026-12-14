"use client";

import React, { useRef, useState } from "react";
import {
  ArrowUp,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { GenerationMode, UploadedAttachment } from "@/types/chat";
import { cn } from "cn";

interface PromptComposerProps {
  prompt: string;
  mode: GenerationMode;
  attachments: UploadedAttachment[];
  isStreaming: boolean;
  onPromptChange: (value: string) => void;
  onModeChange: (mode: GenerationMode) => void;
  onAddAttachment: (attachment: UploadedAttachment) => void;
  onRemoveAttachment: (id: string) => void;
  onSubmit: () => void;
  onStop: () => void;
}

const MODE_OPTIONS: Array<{
  value: GenerationMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: "auto", label: "Auto", icon: Sparkles },
  { value: "image", label: "Image", icon: ImageIcon },
  { value: "video", label: "Video", icon: Film },
];

export function PromptComposer({
  prompt,
  mode,
  attachments,
  isStreaming,
  onPromptChange,
  onModeChange,
  onAddAttachment,
  onRemoveAttachment,
  onSubmit,
  onStop,
}: PromptComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleUploadFiles = async (files: FileList | File[]) => {
    const fileList = Array.from(files).filter((f) =>
      f.type.startsWith("image/")
    );
    if (fileList.length === 0) {
      setUploadError("Please select a PNG, JPEG, WebP, or GIF image.");
      return;
    }

    setUploadError(null);
    setIsUploading(true);

    try {
      for (const file of fileList.slice(0, 3)) {
        const previewUrl = URL.createObjectURL(file);
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = (await res.json()) as {
          url?: string;
          name?: string;
          mimeType?: string;
          size?: number;
          error?: { message?: string };
        };

        if (!res.ok || !data.url) {
          URL.revokeObjectURL(previewUrl);
          throw new Error(data.error?.message || "Image upload failed.");
        }

        onAddAttachment({
          id: crypto.randomUUID(),
          url: data.url,
          name: data.name || file.name,
          mimeType: data.mimeType || file.type,
          size: data.size || file.size,
          previewUrl,
        });
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload reference image."
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && !isUploading && (prompt.trim() || attachments.length > 0)) {
        onSubmit();
      }
    }
  };

  const canSend =
    !isStreaming &&
    !isUploading &&
    (prompt.trim().length > 0 || attachments.length > 0);

  return (
    <div className="mx-auto w-full max-w-4xl px-3 pb-4 pt-2 sm:px-6">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files.length > 0) {
            void handleUploadFiles(e.dataTransfer.files);
          }
        }}
        className={cn(
          "relative rounded-2xl border bg-[#11131c]/95 p-3 shadow-2xl shadow-black/50 backdrop-blur-xl transition-all",
          isDragging
            ? "border-violet-400 ring-2 ring-violet-500/30"
            : "border-white/[0.1] focus-within:border-violet-500/50 focus-within:ring-2 focus-within:ring-violet-500/15"
        )}
      >
        {/* Attached Reference Images */}
        {attachments.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-2 px-1">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="group relative flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-1.5 pr-7"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={att.previewUrl || att.url}
                  alt={att.name}
                  className="size-10 rounded-lg object-cover"
                />
                <div className="max-w-[140px]">
                  <p className="truncate text-xs font-medium text-zinc-200">
                    {att.name}
                  </p>
                  <p className="text-[10px] text-zinc-500">Reference attached</p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  className="absolute top-1.5 right-1.5 rounded-full bg-white/10 p-0.5 text-zinc-300 hover:bg-red-500/30 hover:text-white"
                  aria-label={`Remove ${att.name}`}
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {uploadError && (
          <div className="mb-2 flex items-center justify-between rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs text-red-300">
            <span>{uploadError}</span>
            <button
              type="button"
              onClick={() => setUploadError(null)}
              className="text-red-300 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        <Textarea
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          placeholder="Describe an image or video to create, or ask to refine your last result..."
          className="min-h-[58px] max-h-44 w-full resize-none border-0 bg-transparent px-1.5 py-1 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:ring-0"
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Image upload trigger */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  void handleUploadFiles(e.target.files);
                }
              }}
            />

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isUploading || isStreaming}
              onClick={() => fileInputRef.current?.click()}
              className="h-8 gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs text-zinc-300 hover:bg-white/[0.08] hover:text-white"
            >
              {isUploading ? (
                <Loader2 className="size-3.5 animate-spin text-violet-400" />
              ) : (
                <ImagePlus className="size-3.5 text-violet-400" />
              )}
              {isUploading ? "Uploading..." : "Attach Image"}
            </Button>

            {/* Mode selection */}
            <div className="inline-flex items-center rounded-xl border border-white/[0.08] bg-black/35 p-0.5">
              {MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = mode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onModeChange(opt.value)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
                      active
                        ? "bg-white/[0.12] text-white shadow-xs"
                        : "text-zinc-400 hover:text-zinc-200"
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-3",
                        opt.value === "video"
                          ? "text-cyan-400"
                          : opt.value === "image"
                            ? "text-violet-400"
                            : "text-amber-300"
                      )}
                    />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] text-zinc-500 sm:inline">
              Enter to generate
            </span>

            {isStreaming ? (
              <Button
                type="button"
                size="sm"
                onClick={onStop}
                className="h-8.5 gap-1.5 rounded-xl bg-red-600/90 px-3.5 text-xs font-medium text-white hover:bg-red-500"
              >
                <Square className="size-3 fill-current" />
                Stop
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={!canSend}
                onClick={onSubmit}
                className="h-8.5 gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 text-xs font-medium text-white shadow-md shadow-violet-950/50 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40"
              >
                Generate
                <ArrowUp className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
