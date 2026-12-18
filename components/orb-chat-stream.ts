import type { OrbLesson } from "@/data/orb-lessons";

export type OrbChatMessage = { role: "user" | "assistant"; content: string };

async function consumeEventStream(
  response: Response,
  onDelta: (text: string) => void,
  onMode: (mode: "preview" | "ai") => void,
) {
  if (!response.body) throw new Error("ORB couldn’t open a response stream. Please retry.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "message";
  let dataLines: string[] = [];
  let sawDone = false;
  let sawText = false;

  function dispatch() {
    if (!dataLines.length) { currentEvent = "message"; return; }
    const payload = JSON.parse(dataLines.join("\n")) as { text?: string; mode?: "preview" | "ai"; message?: string };
    if (currentEvent === "meta" && (payload.mode === "preview" || payload.mode === "ai")) onMode(payload.mode);
    else if (currentEvent === "delta" && typeof payload.text === "string") { sawText = sawText || payload.text.length > 0; onDelta(payload.text); }
    else if (currentEvent === "done") sawDone = true;
    else if (currentEvent === "error") throw new Error(payload.message || "ORB couldn’t finish that response. Please retry.");
    currentEvent = "message";
    dataLines = [];
  }

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        const line = buffer.slice(0, newline).replace(/\r$/, "");
        buffer = buffer.slice(newline + 1);
        if (!line) dispatch();
        else if (!line.startsWith(":")) {
          const colon = line.indexOf(":");
          const field = colon < 0 ? line : line.slice(0, colon);
          const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
          if (field === "event") currentEvent = value;
          else if (field === "data") dataLines.push(value);
        }
        newline = buffer.indexOf("\n");
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) {
      const colon = buffer.indexOf(":");
      const field = colon < 0 ? buffer : buffer.slice(0, colon);
      const value = colon < 0 ? "" : buffer.slice(colon + 1).replace(/^ /, "");
      if (field === "event") currentEvent = value;
      else if (field === "data") dataLines.push(value);
    }
    dispatch();
    if (!sawDone || !sawText) throw new Error("The response stream ended early. Your question is ready to retry.");
  } catch (error) {
    await reader.cancel(error).catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}

export async function streamOrbAnswer({ lesson, messages, signal, onDelta, onMode = () => {} }: {
  lesson?: OrbLesson;
  messages: readonly OrbChatMessage[];
  signal: AbortSignal;
  onDelta: (text: string) => void;
  onMode?: (mode: "preview" | "ai") => void;
}) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lesson, messages: messages.slice(-12).map(({ role, content }) => ({ role, content })) }),
    signal,
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(typeof result?.error === "string" ? result.error : "ORB couldn’t respond just now.");
  }
  await consumeEventStream(response, onDelta, onMode);
}
