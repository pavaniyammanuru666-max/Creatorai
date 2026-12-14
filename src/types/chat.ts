export type GenerationMode = "auto" | "image" | "video";

export type AspectRatioOption = "auto" | "1:1" | "16:9" | "9:16" | "4:3" | "3:4";
export type ResolutionOption = "auto" | "720p" | "1080p" | "2K";
export type DurationOption = "auto" | "5" | "10";

export interface CreatorSettings {
  askOnAmbiguity: boolean;
  defaultMode: GenerationMode;
  aspectRatio: AspectRatioOption;
  resolution: ResolutionOption;
  videoDuration: DurationOption;
  generateAudio: boolean;
}

export interface UploadedAttachment {
  id: string;
  url: string;
  name: string;
  mimeType: string;
  size: number;
  previewUrl?: string;
}

export interface SerializedArtifactFile {
  role: string;
  url: string;
  mime_type: string;
  url_expires_at?: string | null;
}

export interface SerializedArtifact {
  id: string;
  type: "fal.artifact";
  kind: "media" | "file" | "data" | "composition";
  media_type?: "image" | "video" | "audio" | "3d";
  revision: 1;
  produced_by?: string;
  files?: SerializedArtifactFile[];
  metadata?: Record<string, unknown>;
}

export interface SerializedOperation {
  id: string;
  type: "fal.operation";
  kind: string;
  name: string;
  status: "queued" | "in_progress" | "completed" | "failed" | "cancelled";
  parent_id?: string;
  artifact_ids: string[];
  error: { code: string; message: string } | null;
  progress?: {
    completed: number;
    total?: number;
    message?: string;
  };
}

export interface SerializedQuestion {
  id: string;
  text: string;
  multiple: boolean;
  options: Array<{
    id: string;
    label: string;
    description?: string;
  }>;
  allow_text: boolean;
}

export type SerializedInputRequest = {
  id: string;
  type: "fal.input_request";
  status: "pending" | "answered" | "rejected" | "expired" | "cancelled";
  prompt: string;
  expires_at?: string;
} & (
  | {
      kind: "clarification";
      questions: SerializedQuestion[];
    }
  | {
      kind: "approval";
      target: {
        item_id: string;
        revision: number;
      };
      accepted_answers: Array<"approve" | "reject">;
    }
);

export interface SerializedActivity {
  id: string;
  turn_id: string;
  label: string;
  status: "running" | "completed";
  started_at: number;
  ended_at?: number;
  duration_ms?: number;
  kind: "tool" | "reasoning";
  node?: string;
  name?: string;
  content?: string;
}

export type AgentRunStatus =
  | "queued"
  | "in_progress"
  | "completed"
  | "incomplete"
  | "failed"
  | "cancelled";

export type AgentRunPhase =
  | "queued"
  | "running"
  | "waiting_for_input"
  | "cancelling"
  | "finished";

export interface SerializedAgentSnapshot {
  id: string;
  conversationId: string;
  status: AgentRunStatus;
  phase: AgentRunPhase;
  sequenceNumber: number;
  outputText: string;
  operations: SerializedOperation[];
  artifacts: SerializedArtifact[];
  finalArtifactIds: string[];
  pendingInputs: SerializedInputRequest[];
  activities: SerializedActivity[];
  error: { code: string; message: string } | null;
  usage: {
    input_tokens?: number;
    output_tokens?: number;
    cost?: {
      currency: "USD";
      estimated?: number | null;
      reserved?: number | null;
      settled?: number | null;
    };
  } | null;
}

export type AgentAnswerPayload =
  | {
      kind: "answers";
      answers: Array<{
        question_id: string;
        selected_option_ids: string[];
        text?: string;
      }>;
    }
  | {
      kind: "approval";
      decision: "approve" | "reject";
    };

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  createdAt: number;
  text: string;
  mode?: GenerationMode;
  attachments?: UploadedAttachment[];
  snapshot?: SerializedAgentSnapshot;
  isStreaming?: boolean;
  error?: {
    code: string;
    message: string;
  } | null;
  retryPayload?: {
    prompt: string;
    mode: GenerationMode;
    attachments: UploadedAttachment[];
  };
}

export interface Conversation {
  id: string;
  title: string;
  falConversationId?: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface ExploreTemplate {
  id: string;
  title: string;
  category: "Image" | "Video" | "Edit" | "Brand";
  mode: GenerationMode;
  prompt: string;
  description: string;
  gradient: string;
  tag: string;
}
