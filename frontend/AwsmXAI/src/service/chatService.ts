import apiClient, { base_url } from "./baseApi";
import type {
  LoadMessagesResponse,
  StreamEvent,
  ThreadOut,
  UserInput,
} from "../types/chat";

const apiBase = base_url.replace(/\/+$/, "");
const aiServiceApi = `${apiBase}/api/model`;

export interface StreamCallbacks {
  onMeta?: (threadId: string, title: string) => void;
  onThinking?: (thinking: string, threadId: string) => void;
  onToken: (token: string, threadId: string) => void;
  onDone?: (threadId: string) => void;
  onError?: (error: string) => void;
}

function dispatchSseLine(line: string, callbacks: StreamCallbacks): void {
  const trimmed = line.trim();
  if (!trimmed.startsWith("data:")) return;

  const jsonStr = trimmed.slice(5).trim();
  if (!jsonStr) return;

  const event: StreamEvent = JSON.parse(jsonStr);
  if (event.type === "meta") {
    callbacks.onMeta?.(event.thread_id, event.content);
  } else if (event.type === "thinking") {
    callbacks.onThinking?.(event.content, event.thread_id);
  } else if (event.type === "token") {
    callbacks.onToken(event.content, event.thread_id);
  } else if (event.type === "error") {
    callbacks.onError?.(event.content);
  } else if (event.type === "done") {
    callbacks.onDone?.(event.thread_id);
  }
}

async function streamSSE(
  path: string,
  body: UserInput,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch(path, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("text/html")) {
    throw new Error("Backend API unavailable (received HTML instead of SSE stream)");
  }

  if (!response.body) {
    throw new Error("Response body is empty");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      dispatchSseLine(line, callbacks);
    }
  }

  if (buffer.trim()) {
    dispatchSseLine(buffer, callbacks);
  }
}

const chatService = {
  load_conevrstaion: async (): Promise<
    { conversation?: ThreadOut[] } | ThreadOut[]
  > => {
    const res = await apiClient.get(`${aiServiceApi}/conversation`);
    return res.data;
  },

  load_chat: async (
    thread_id: string,
    before?: string | null
  ): Promise<LoadMessagesResponse> => {
    const res = await apiClient.get<LoadMessagesResponse>(
      `${aiServiceApi}/chat/${thread_id}`,
      { params: before ? { before } : undefined }
    );
    return res.data;
  },

  streamNewChat: (
    userInput: UserInput,
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ) => streamSSE(`${aiServiceApi}/chat`, userInput, callbacks, signal),

  streamContinueChat: (
    thread_id: string,
    userInput: UserInput,
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ) =>
    streamSSE(
      `${aiServiceApi}/chat/send/${thread_id}`,
      userInput,
      callbacks,
      signal
    ),

  updateThreadTitle: async (
    thread_id: string,
    title: string
  ): Promise<ThreadOut> => {
    const res = await apiClient.patch<ThreadOut>(
      `${aiServiceApi}/conversation/${thread_id}`,
      { title }
    );
    return res.data;
  },

  deleteThread: async (thread_id: string): Promise<void> => {
    await apiClient.delete(`${aiServiceApi}/conversation/${thread_id}`);
  },
};

export default chatService;
