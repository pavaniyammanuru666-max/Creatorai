"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, KeyRound, Sliders } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import type {
  AspectRatioOption,
  CreatorSettings,
  DurationOption,
  GenerationMode,
  ResolutionOption,
} from "@/types/chat";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: CreatorSettings;
  onUpdateSettings: (next: CreatorSettings) => void;
  falKeyConfigured: boolean | null;
}

export function SettingsDialog({
  open,
  onOpenChange,
  settings,
  onUpdateSettings,
  falKeyConfigured,
}: SettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg border border-white/[0.1] bg-[#10121a] text-zinc-100 p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
            <Sliders className="size-4 text-violet-400" />
            Studio Settings
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Configure default fal Agent behavior, output dimensions, and inspect server API readiness.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-5">
          {/* Server API Status */}
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-lg bg-white/[0.06] p-2">
                <KeyRound className="size-4 text-zinc-300" />
              </div>
              <div className="flex-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-zinc-200">
                    Server fal.ai Connection
                  </span>
                  {falKeyConfigured === true ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 className="size-3" />
                      Connected
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                      <AlertTriangle className="size-3" />
                      Not Configured
                    </span>
                  )}
                </div>
                <p className="mt-1 text-zinc-400 leading-relaxed">
                  {falKeyConfigured === true
                    ? "FAL_KEY is securely loaded on the Next.js server and never exposed to the browser."
                    : "Set FAL_KEY in .env.local with the AGENT permission preset and restart the server."}
                </p>
              </div>
            </div>
          </div>

          <Separator className="bg-white/[0.07]" />

          {/* Agent Ambiguity Behavior */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-200">
                Ask clarifying questions
              </p>
              <p className="text-xs text-zinc-400">
                Let the agent pause and clarify vague creative briefs before generating.
              </p>
            </div>
            <Switch
              checked={settings.askOnAmbiguity}
              onCheckedChange={(checked) =>
                onUpdateSettings({ ...settings, askOnAmbiguity: checked })
              }
            />
          </div>

          {/* Default Mode */}
          <div className="grid grid-cols-2 items-center gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-200">Default mode</p>
              <p className="text-xs text-zinc-400">
                Starting composer selection.
              </p>
            </div>
            <Select
              value={settings.defaultMode}
              onValueChange={(value) => {
                if (value) {
                  onUpdateSettings({
                    ...settings,
                    defaultMode: value as GenerationMode,
                  });
                }
              }}
            >
              <SelectTrigger className="w-full border-white/[0.1] bg-white/[0.04]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/[0.1] bg-[#141621]">
                <SelectItem value="auto">Auto (Agent decides)</SelectItem>
                <SelectItem value="image">Image</SelectItem>
                <SelectItem value="video">Video</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Aspect Ratio */}
          <div className="grid grid-cols-2 items-center gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-200">Aspect ratio</p>
              <p className="text-xs text-zinc-400">
                Passed as a studio override.
              </p>
            </div>
            <Select
              value={settings.aspectRatio}
              onValueChange={(value) => {
                if (value) {
                  onUpdateSettings({
                    ...settings,
                    aspectRatio: value as AspectRatioOption,
                  });
                }
              }}
            >
              <SelectTrigger className="w-full border-white/[0.1] bg-white/[0.04]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/[0.1] bg-[#141621]">
                <SelectItem value="auto">Auto</SelectItem>
                <SelectItem value="1:1">1:1 Square</SelectItem>
                <SelectItem value="16:9">16:9 Landscape</SelectItem>
                <SelectItem value="9:16">9:16 Portrait</SelectItem>
                <SelectItem value="4:3">4:3 Classic</SelectItem>
                <SelectItem value="3:4">3:4 Poster</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Resolution & Video Duration */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-xs font-medium text-zinc-300">
                Resolution
              </p>
              <Select
                value={settings.resolution}
                onValueChange={(value) => {
                  if (value) {
                    onUpdateSettings({
                      ...settings,
                      resolution: value as ResolutionOption,
                    });
                  }
                }}
              >
                <SelectTrigger className="w-full border-white/[0.1] bg-white/[0.04]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-white/[0.1] bg-[#141621]">
                  <SelectItem value="auto">Auto</SelectItem>
                  <SelectItem value="720p">720p</SelectItem>
                  <SelectItem value="1080p">1080p</SelectItem>
                  <SelectItem value="2K">2K</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-zinc-300">
                Video duration
              </p>
              <Select
                value={settings.videoDuration}
                onValueChange={(value) => {
                  if (value) {
                    onUpdateSettings({
                      ...settings,
                      videoDuration: value as DurationOption,
                    });
                  }
                }}
              >
                <SelectTrigger className="w-full border-white/[0.1] bg-white/[0.04]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-white/[0.1] bg-[#141621]">
                  <SelectItem value="auto">Auto</SelectItem>
                  <SelectItem value="5">5 seconds</SelectItem>
                  <SelectItem value="10">10 seconds</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-200">
                Generate video audio
              </p>
              <p className="text-xs text-zinc-400">
                Include native sound when supported by the video model.
              </p>
            </div>
            <Switch
              checked={settings.generateAudio}
              onCheckedChange={(checked) =>
                onUpdateSettings({ ...settings, generateAudio: checked })
              }
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
