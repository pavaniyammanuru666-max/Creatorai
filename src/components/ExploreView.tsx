"use client";

import React, { useState } from "react";
import { ArrowUpRight, Compass, Film, Image as ImageIcon, Sparkles, Wand2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EXPLORE_TEMPLATES } from "@/lib/presets";
import type { ExploreTemplate, GenerationMode } from "@/types/chat";
import { cn } from "cn";

interface ExploreViewProps {
  onUseTemplate: (prompt: string, mode: GenerationMode) => void;
}

const CATEGORIES: Array<"All" | ExploreTemplate["category"]> = [
  "All",
  "Image",
  "Video",
  "Edit",
  "Brand",
];

export function ExploreView({ onUseTemplate }: ExploreViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | ExploreTemplate["category"]
  >("All");

  const filtered =
    selectedCategory === "All"
      ? EXPLORE_TEMPLATES
      : EXPLORE_TEMPLATES.filter((t) => t.category === selectedCategory);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300">
            <Compass className="size-3.5" />
            Creative Studio Templates
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            Explore Workflows
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Launch curated prompts for cinematic posters, studio photography, motion reels, and multi-turn direction.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                selectedCategory === category
                  ? "bg-violet-600 text-white"
                  : "border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200"
              )}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11131b] p-5 transition-all hover:border-violet-500/40 hover:bg-[#141722]"
          >
            <div
              className={cn(
                "pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-br opacity-75 blur-xl transition-opacity group-hover:opacity-100",
                item.gradient
              )}
            />

            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant="secondary"
                  className="border border-white/10 bg-black/40 text-[11px] text-zinc-200 backdrop-blur-md"
                >
                  {item.mode === "video" ? (
                    <Film className="mr-1 size-3 text-cyan-400" />
                  ) : item.mode === "image" ? (
                    <ImageIcon className="mr-1 size-3 text-violet-400" />
                  ) : (
                    <Sparkles className="mr-1 size-3 text-amber-300" />
                  )}
                  {item.tag}
                </Badge>

                <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                  {item.category}
                </span>
              </div>

              <h2 className="mt-4 text-base font-semibold text-zinc-100">
                {item.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                {item.description}
              </p>

              <div className="mt-4 rounded-xl border border-white/[0.06] bg-black/35 p-3 font-mono text-[11px] leading-relaxed text-zinc-300 line-clamp-3">
                {item.prompt}
              </div>
            </div>

            <div className="relative mt-5 flex items-center justify-end">
              <Button
                size="sm"
                onClick={() => onUseTemplate(item.prompt, item.mode)}
                className="gap-1.5 rounded-lg bg-white/[0.08] text-zinc-100 hover:bg-violet-600 hover:text-white"
              >
                <Wand2 className="size-3.5" />
                Load in Studio
                <ArrowUpRight className="size-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
