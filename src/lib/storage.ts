import type { Conversation, CreatorSettings } from "@/types/chat";

const CONVERSATIONS_KEY = "creatorai_conversations_v1";
const ACTIVE_CONVERSATION_KEY = "creatorai_active_conversation_v1";
const SETTINGS_KEY = "creatorai_settings_v1";

export const DEFAULT_SETTINGS: CreatorSettings = {
  askOnAmbiguity: true,
  defaultMode: "auto",
  aspectRatio: "auto",
  resolution: "auto",
  videoDuration: "auto",
  generateAudio: false,
};

export function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Conversation =>
          Boolean(item && typeof item.id === "string" && Array.isArray(item.messages))
      )
      .map((conv) => ({
        ...conv,
        messages: conv.messages.map((msg) => ({
          ...msg,
          // Never leave stale streaming spinners after a page reload
          isStreaming: false,
        })),
      }));
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  if (typeof window === "undefined") return;
  try {
    // Strip transient blob preview URLs before storing
    const sanitized = conversations.slice(0, 40).map((conv) => ({
      ...conv,
      messages: conv.messages.map((msg) => ({
        ...msg,
        isStreaming: false,
        attachments: msg.attachments?.map((att) => ({
          ...att,
          previewUrl: undefined,
        })),
      })),
    }));
    window.localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadActiveConversationId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_CONVERSATION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveConversationId(id: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_CONVERSATION_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadSettings(): CreatorSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: CreatorSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function deriveConversationTitle(prompt: string): string {
  const cleaned = prompt.replace(/\s+/g, " ").trim();
  if (!cleaned) return "New Creation";
  return cleaned.length > 46 ? `${cleaned.slice(0, 43)}...` : cleaned;
}
