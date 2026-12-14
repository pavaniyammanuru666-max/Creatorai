"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Film,
  Image as ImageIcon,
  Layers,
  Menu,
  MessageSquarePlus,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExploreView } from "@/components/ExploreView";
import { MessageBubble } from "@/components/MessageBubble";
import { PromptComposer } from "@/components/PromptComposer";
import { SettingsDialog } from "@/components/SettingsDialog";
import { Sidebar, type StudioSection } from "@/components/Sidebar";
import { WELCOME_SUGGESTIONS } from "@/lib/presets";
import { consumeAgentSse } from "@/lib/sse-client";
import {
  DEFAULT_SETTINGS,
  deriveConversationTitle,
  loadActiveConversationId,
  loadConversations,
  loadSettings,
  saveActiveConversationId,
  saveConversations,
  saveSettings,
} from "@/lib/storage";
import type {
  AgentAnswerPayload,
  ChatMessage,
  Conversation,
  CreatorSettings,
  GenerationMode,
  UploadedAttachment,
} from "@/types/chat";

export function CreatorStudio() {
  const [hydrated, setHydrated] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [settings, setSettings] = useState<CreatorSettings>(DEFAULT_SETTINGS);
  const [activeSection, setActiveSection] = useState<StudioSection>("chat");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [falKeyConfigured, setFalKeyConfigured] = useState<boolean | null>(
    null
  );

  // Composer state
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<GenerationMode>("auto");
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);

  // Streaming control
  const [streamingConversationId, setStreamingConversationId] = useState<
    string | null
  >(null);
  const [activeResponseId, setActiveResponseId] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Hydrate persisted state and check server health
  useEffect(() => {
    const savedConvs = loadConversations();
    const savedActiveId = loadActiveConversationId();
    const savedSettings = loadSettings();

    setConversations(savedConvs);
    if (
      savedActiveId &&
      savedConvs.some((conversation) => conversation.id === savedActiveId)
    ) {
      setActiveConversationId(savedActiveId);
    }
    setSettings(savedSettings);
    setMode(savedSettings.defaultMode);
    setHydrated(true);

    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        setFalKeyConfigured(Boolean(data.configured));
      })
      .catch(() => {
        setFalKeyConfigured(null);
      });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveConversations(conversations);
  }, [conversations, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveActiveConversationId(activeConversationId);
  }, [activeConversationId, hydrated]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const isStreaming =
    streamingConversationId !== null &&
    streamingConversationId === activeConversationId;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages.length, activeConversation?.messages]);

  const handleUpdateSettings = (next: CreatorSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleNewChat = () => {
    setActiveSection("chat");
    setActiveConversationId(null);
    setPrompt("");
    setAttachments([]);
    setMode(settings.defaultMode);
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConversationId === id) {
      setActiveConversationId(null);
    }
  };

  const updateAssistantMessage = (
    conversationId: string,
    assistantMessageId: string,
    updater: (msg: ChatMessage) => ChatMessage
  ) => {
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        return {
          ...conv,
          updatedAt: Date.now(),
          messages: conv.messages.map((m) =>
            m.id === assistantMessageId ? updater(m) : m
          ),
        };
      })
    );
  };

  const setConversationFalId = (
    conversationId: string,
    falConversationId: string
  ) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId && !conv.falConversationId
          ? { ...conv, falConversationId }
          : conv
      )
    );
  };

  const runPromptTurn = async (params: {
    promptText: string;
    turnMode: GenerationMode;
    turnAttachments: UploadedAttachment[];
    targetConversationId?: string | null;
    replaceAssistantMessageId?: string;
  }) => {
    const {
      promptText,
      turnMode,
      turnAttachments,
      targetConversationId,
      replaceAssistantMessageId,
    } = params;

    const existingConv = targetConversationId
      ? conversations.find((c) => c.id === targetConversationId) ?? null
      : null;

    const convId = existingConv?.id ?? crypto.randomUUID();
    const now = Date.now();
    const assistantMsgId = replaceAssistantMessageId ?? crypto.randomUUID();

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      createdAt: now,
      text: promptText,
      mode: turnMode,
      attachments: turnAttachments,
    };

    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      createdAt: now + 1,
      text: "",
      isStreaming: true,
      error: null,
      retryPayload: {
        prompt: promptText,
        mode: turnMode,
        attachments: turnAttachments,
      },
    };

    if (!existingConv) {
      const newConversation: Conversation = {
        id: convId,
        title: deriveConversationTitle(promptText || "Image Reference Edit"),
        createdAt: now,
        updatedAt: now,
        messages: [userMessage, placeholderAssistant],
      };
      setConversations((prev) => [newConversation, ...prev]);
      setActiveConversationId(convId);
    } else if (replaceAssistantMessageId) {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === convId
            ? {
                ...conv,
                updatedAt: now,
                messages: conv.messages.map((m) =>
                  m.id === replaceAssistantMessageId ? placeholderAssistant : m
                ),
              }
            : conv
        )
      );
    } else {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === convId
            ? {
                ...conv,
                updatedAt: now,
                messages: [...conv.messages, userMessage, placeholderAssistant],
              }
            : conv
        )
      );
    }

    setActiveSection("chat");
    setStreamingConversationId(convId);
    setActiveResponseId(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await consumeAgentSse(
        "/api/agent/stream",
        {
          prompt: promptText,
          mode: turnMode,
          conversationId: existingConv?.falConversationId,
          imageUrls: turnAttachments.map((a) => a.url),
          settings,
        },
        {
          onSnapshot: (snapshot) => {
            setActiveResponseId(snapshot.id);
            if (snapshot.conversationId) {
              setConversationFalId(convId, snapshot.conversationId);
            }
            const waitingForInput = snapshot.phase === "waiting_for_input";
            const terminal =
              snapshot.status === "completed" ||
              snapshot.status === "failed" ||
              snapshot.status === "cancelled" ||
              snapshot.status === "incomplete";

            updateAssistantMessage(convId, assistantMsgId, (msg) => ({
              ...msg,
              text: snapshot.outputText || msg.text,
              snapshot,
              isStreaming: !(terminal || waitingForInput),
              error: snapshot.error,
            }));
          },
          onError: (err) => {
            updateAssistantMessage(convId, assistantMsgId, (msg) => ({
              ...msg,
              isStreaming: false,
              error: err,
            }));
          },
          onDone: () => {
            updateAssistantMessage(convId, assistantMsgId, (msg) => ({
              ...msg,
              isStreaming: false,
            }));
          },
        },
        controller.signal
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        updateAssistantMessage(convId, assistantMsgId, (msg) => ({
          ...msg,
          isStreaming: false,
          error: {
            code: "NETWORK_ERROR",
            message:
              err instanceof Error
                ? err.message
                : "Connection interrupted while streaming response.",
          },
        }));
      } else {
        updateAssistantMessage(convId, assistantMsgId, (msg) => ({
          ...msg,
          isStreaming: false,
        }));
      }
    } finally {
      setStreamingConversationId(null);
      setActiveResponseId(null);
      abortControllerRef.current = null;
    }
  };

  const handleSubmitComposer = () => {
    const trimmed = prompt.trim();
    if (!trimmed && attachments.length === 0) return;

    const currentPrompt = trimmed;
    const currentAttachments = [...attachments];
    const currentMode = mode;

    setPrompt("");
    setAttachments([]);

    void runPromptTurn({
      promptText: currentPrompt,
      turnMode: currentMode,
      turnAttachments: currentAttachments,
      targetConversationId: activeConversationId,
    });
  };

  const handleStop = async (responseIdToCancel?: string) => {
    const targetResponseId = responseIdToCancel || activeResponseId;
    abortControllerRef.current?.abort();

    if (targetResponseId) {
      try {
        await fetch("/api/agent/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ responseId: targetResponseId }),
        });
      } catch {
        // Ignore cancellation network errors
      }
    }
    setStreamingConversationId(null);
    setActiveResponseId(null);
  };

  const handleSubmitAnswer = async (
    assistantMsgId: string,
    responseId: string,
    inputRequestId: string,
    answer: AgentAnswerPayload
  ) => {
    if (!activeConversationId) return;
    const convId = activeConversationId;

    setStreamingConversationId(convId);
    setActiveResponseId(responseId);
    updateAssistantMessage(convId, assistantMsgId, (msg) => ({
      ...msg,
      isStreaming: true,
      error: null,
    }));

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await consumeAgentSse(
        "/api/agent/answer",
        { responseId, inputRequestId, answer },
        {
          onSnapshot: (snapshot) => {
            const waitingForInput = snapshot.phase === "waiting_for_input";
            const terminal =
              snapshot.status === "completed" ||
              snapshot.status === "failed" ||
              snapshot.status === "cancelled" ||
              snapshot.status === "incomplete";

            updateAssistantMessage(convId, assistantMsgId, (msg) => ({
              ...msg,
              text: snapshot.outputText || msg.text,
              snapshot,
              isStreaming: !(terminal || waitingForInput),
              error: snapshot.error,
            }));
          },
          onError: (err) => {
            updateAssistantMessage(convId, assistantMsgId, (msg) => ({
              ...msg,
              isStreaming: false,
              error: err,
            }));
          },
          onDone: () => {
            updateAssistantMessage(convId, assistantMsgId, (msg) => ({
              ...msg,
              isStreaming: false,
            }));
          },
        },
        controller.signal
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        updateAssistantMessage(convId, assistantMsgId, (msg) => ({
          ...msg,
          isStreaming: false,
          error: {
            code: "ANSWER_ERROR",
            message:
              err instanceof Error
                ? err.message
                : "Failed to submit clarification.",
          },
        }));
      }
    } finally {
      setStreamingConversationId(null);
      setActiveResponseId(null);
      abortControllerRef.current = null;
    }
  };

  const handleUseAsReference = (url: string, filename: string) => {
    setActiveSection("chat");
    setAttachments((prev) => {
      if (prev.some((a) => a.url === url)) return prev;
      return [
        ...prev.slice(0, 2),
        {
          id: crypto.randomUUID(),
          url,
          name: filename,
          mimeType: "image/png",
          size: 0,
        },
      ];
    });
  };

  const handleRetryMessage = (failedMsg: ChatMessage) => {
    if (!failedMsg.retryPayload || !activeConversationId) return;
    void runPromptTurn({
      promptText: failedMsg.retryPayload.prompt,
      turnMode: failedMsg.retryPayload.mode,
      turnAttachments: failedMsg.retryPayload.attachments,
      targetConversationId: activeConversationId,
      replaceAssistantMessageId: failedMsg.id,
    });
  };

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-[#07080c] text-zinc-100">
      {/* Subtle ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/3 h-96 w-96 rounded-full bg-violet-600/[0.08] blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-cyan-500/[0.06] blur-[120px]" />
      </div>

      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        activeSection={activeSection}
        falKeyConfigured={falKeyConfigured}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectConversation={(id) => setActiveConversationId(id)}
        onDeleteConversation={handleDeleteConversation}
        onSelectSection={setActiveSection}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#090a0f]/80 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden text-zinc-300"
              aria-label="Open menu"
            >
              <Menu className="size-4.5" />
            </Button>

            <div className="min-w-0">
              <h2 className="truncate text-sm font-medium text-zinc-100">
                {activeSection === "explore"
                  ? "Explore Creative Templates"
                  : activeConversation?.title || "New Creative Session"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {falKeyConfigured === false && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
              >
                <AlertTriangle className="size-3" />
                Set FAL_KEY
              </button>
            )}
            {activeConversation && activeSection === "chat" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleNewChat}
                className="gap-1.5 text-xs text-zinc-300 hover:bg-white/[0.06] hover:text-white"
              >
                <MessageSquarePlus className="size-3.5" />
                <span className="hidden sm:inline">New Chat</span>
              </Button>
            )}
          </div>
        </header>

        {activeSection === "explore" ? (
          <div className="flex-1 overflow-y-auto">
            <ExploreView
              onUseTemplate={(tplPrompt, tplMode) => {
                setActiveSection("chat");
                setActiveConversationId(null);
                setPrompt(tplPrompt);
                setMode(tplMode);
              }}
            />
          </div>
        ) : (
          <>
            {/* Scrollable Chat / Welcome Area */}
            <div className="flex-1 overflow-y-auto">
              {!activeConversation || activeConversation.messages.length === 0 ? (
                <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-center px-4 py-10 sm:px-8">
                  <div className="text-center">
                    <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
                      <Sparkles className="size-3.5" />
                      Powered by fal Agent SDK
                    </div>

                    <h1 className="mt-5 bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-5xl">
                      What will you create today?
                    </h1>
                    <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                      Describe an image, cinematic video, or visual edit in plain English. CreatorAI plans the workflow, clarifies ambiguity, and refines results across turns.
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1">
                        <ImageIcon className="size-3.5 text-violet-400" />
                        Text-to-Image
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1">
                        <Film className="size-3.5 text-cyan-400" />
                        Text &amp; Image-to-Video
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1">
                        <Layers className="size-3.5 text-emerald-400" />
                        Reference Editing
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1">
                        <Wand2 className="size-3.5 text-amber-300" />
                        Multi-Turn Refinement
                      </span>
                    </div>
                  </div>

                  {/* Example Prompt Grid */}
                  <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {WELCOME_SUGGESTIONS.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => {
                          void runPromptTurn({
                            promptText: item.prompt,
                            turnMode: item.mode,
                            turnAttachments: [],
                          });
                        }}
                        className="group rounded-2xl border border-white/[0.08] bg-[#10121a]/80 p-4 text-left transition-all hover:border-violet-500/40 hover:bg-[#141723]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-zinc-100 group-hover:text-white">
                            {item.title}
                          </span>
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-zinc-400 group-hover:text-violet-300">
                            {item.badge}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                          {item.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mx-auto w-full max-w-4xl space-y-6 px-3 py-6 sm:px-6">
                  {activeConversation.messages.map((msg) => (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      onRetry={handleRetryMessage}
                      onCancel={(responseId) => void handleStop(responseId)}
                      onSubmitAnswer={(responseId, inputRequestId, answer) =>
                        void handleSubmitAnswer(
                          msg.id,
                          responseId,
                          inputRequestId,
                          answer
                        )
                      }
                      onUseAsReference={handleUseAsReference}
                    />
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Bottom Prompt Composer */}
            <div className="shrink-0 bg-gradient-to-t from-[#07080c] via-[#07080c]/95 to-transparent pt-1">
              <PromptComposer
                prompt={prompt}
                mode={mode}
                attachments={attachments}
                isStreaming={isStreaming}
                onPromptChange={setPrompt}
                onModeChange={setMode}
                onAddAttachment={(att) =>
                  setAttachments((prev) => [...prev.slice(0, 2), att])
                }
                onRemoveAttachment={(id) =>
                  setAttachments((prev) => prev.filter((a) => a.id !== id))
                }
                onSubmit={handleSubmitComposer}
                onStop={() => void handleStop()}
              />
            </div>
          </>
        )}
      </main>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        falKeyConfigured={falKeyConfigured}
      />
    </div>
  );
}
