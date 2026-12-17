"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Compass,
  Image as ImageIcon,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { Conversation } from "@/types/chat";
import { cn } from "cn";

export type StudioSection = "chat" | "explore";

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  activeSection: StudioSection;
  falKeyConfigured: boolean | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onSelectSection: (section: StudioSection) => void;
  onOpenSettings: () => void;
}

function getConversationMediaStats(conv: Conversation) {
  let images = 0;
  let videos = 0;
  for (const msg of conv.messages) {
    for (const art of msg.snapshot?.artifacts ?? []) {
      if (art.media_type === "image") images += art.files?.length ?? 1;
      if (art.media_type === "video") videos += art.files?.length ?? 1;
    }
  }
  return { images, videos };
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function Sidebar({
  conversations,
  activeConversationId,
  activeSection,
  falKeyConfigured,
  mobileOpen,
  onCloseMobile,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onSelectSection,
  onOpenSettings,
}: SidebarProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  const sidebarBody = (
    <div className="flex h-full w-72 flex-col border-r border-white/[0.08] bg-[#0b0c12]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <button
          type="button"
          onClick={() => {
            onSelectSection("chat");
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-500 shadow-lg shadow-violet-500/20">
            <Sparkles className="size-4.5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold tracking-tight text-zinc-100">
                CreatorAI
              </span>
              <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-medium text-violet-300">
                Studio
              </span>
            </div>
            <p className="text-[11px] text-zinc-500">fal Agent Workspace</p>
          </div>
        </button>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onCloseMobile}
          className="md:hidden text-zinc-400 hover:text-zinc-100"
          aria-label="Close sidebar"
        >
          <X className="size-4" />
        </Button>
      </div>

      {/* Primary actions */}
      <div className="px-3 pb-3 space-y-1.5">
        <Button
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full justify-start gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500 shadow-md shadow-violet-950/50 h-9.5"
        >
          <Plus className="size-4" />
          New Chat
        </Button>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onSelectSection("explore");
              onCloseMobile();
            }}
            className={cn(
              "flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
              activeSection === "explore"
                ? "bg-white/[0.08] text-white"
                : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
            )}
          >
            <Compass className="size-3.5 text-cyan-400" />
            Explore
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-200"
          >
            <Settings className="size-3.5 text-zinc-400" />
            Settings
          </button>
        </div>
      </div>

      <Separator className="bg-white/[0.06]" />

      {/* Recent conversations */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          Recent Creations
        </span>
        {conversations.length > 0 && (
          <span className="text-[11px] text-zinc-600">
            {conversations.length}
          </span>
        )}
      </div>

      <ScrollArea className="flex-1 px-2.5">
        {conversations.length === 0 ? (
          <div className="mx-1.5 my-2 rounded-xl border border-dashed border-white/[0.07] bg-white/[0.015] p-4 text-center">
            <MessageSquare className="mx-auto mb-2 size-4 text-zinc-600" />
            <p className="text-xs text-zinc-400">No conversations yet</p>
            <p className="mt-0.5 text-[11px] text-zinc-600">
              Start a prompt to generate images or videos.
            </p>
          </div>
        ) : (
          <div className="space-y-1 pb-4">
            {conversations.map((conv) => {
              const isActive =
                activeSection === "chat" && conv.id === activeConversationId;
              const stats = getConversationMediaStats(conv);

              return (
                <div
                  key={conv.id}
                  className={cn(
                    "group relative flex items-center gap-2 rounded-xl px-2.5 py-2 transition-all",
                    isActive
                      ? "bg-white/[0.09] text-zinc-100 ring-1 ring-white/[0.08]"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection("chat");
                      onSelectConversation(conv.id);
                      onCloseMobile();
                    }}
                    className="flex min-w-0 flex-1 flex-col text-left"
                  >
                    <span className="truncate text-xs font-medium leading-5">
                      {conv.title}
                    </span>
                    <div className="mt-0.5 flex items-center gap-2 text-[10px] text-zinc-500">
                      <span>{formatRelativeTime(conv.updatedAt)}</span>
                      {stats.images > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-violet-300/80">
                          <ImageIcon className="size-2.5" />
                          {stats.images}
                        </span>
                      )}
                      {stats.videos > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-cyan-300/80">
                          <Video className="size-2.5" />
                          {stats.videos}
                        </span>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteConversation(conv.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded-md p-1 text-zinc-500 hover:bg-white/[0.08] hover:text-red-400 transition-opacity"
                    aria-label={`Delete conversation ${conv.title}`}
                    title="Delete conversation"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* Footer status */}
      <div className="border-t border-white/[0.06] p-3">
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-left transition-colors hover:bg-white/[0.05]"
        >
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "size-2 rounded-full",
                falKeyConfigured === true
                  ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                  : falKeyConfigured === false
                    ? "bg-amber-400"
                    : "bg-zinc-500 animate-pulse"
              )}
            />
            <span className="text-xs font-medium text-zinc-300">
              {falKeyConfigured === true
                ? "fal Agent Ready"
                : falKeyConfigured === false
                  ? "FAL_KEY Needed"
                  : "Checking API..."}
            </span>
          </div>
          <span className="text-[10px] text-zinc-500">v1</span>
        </button>
        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
          className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-200 disabled:opacity-60"
        >
          {signingOut ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <LogOut className="size-3.5" />
          )}
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden md:block h-full shrink-0">{sidebarBody}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
