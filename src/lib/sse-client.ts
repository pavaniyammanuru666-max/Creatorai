import type { SerializedAgentSnapshot } from "@/types/chat";

export type StreamEvent =
  | { type: "snapshot"; snapshot: SerializedAgentSnapshot }
  | { type: "done" }
  | { type: "error"; error: { code: string; message: string } };

export async function consumeAgentSse(
  url: string,
  body: unknown,
  handlers: {
    onSnapshot: (snapshot: SerializedAgentSnapshot) => void;
    onError: (error: { code: string; message: string }) => void;
    onDone?: () => void;
  },
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    let code = "REQUEST_FAILED";
    let message = `Request failed (${response.status})`;
    try {
      const json = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      if (json.error?.code) code = json.error.code;
      if (json.error?.message) message = json.error.message;
    } catch {
      // Ignore JSON parse errors on error bodies
    }
    handlers.onError({ code, message });
    return;
  }

  if (!response.body) {
    handlers.onError({
      code: "NO_STREAM",
      message: "Server did not return a response stream.",
    });
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      const lines = frame.split("\n");
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const rawJson = line.slice(5).trim();
        if (!rawJson) continue;
        try {
          const event = JSON.parse(rawJson) as StreamEvent;
          if (event.type === "snapshot") {
            handlers.onSnapshot(event.snapshot);
          } else if (event.type === "error") {
            handlers.onError(event.error);
          } else if (event.type === "done") {
            handlers.onDone?.();
          }
        } catch {
          // Ignore malformed keepalive or partial lines
        }
      }
    }
  }
}
