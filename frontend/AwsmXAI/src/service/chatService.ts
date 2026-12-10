import apiClient from './baseApi';
import type {
  LoadMessagesResponse,
  StreamEvent,
  ThreadOut,
  UserInput,
} from '../types/chat';

const BASE_URL = 'http://localhost:8080';
const aiSeviceAPi = '/api/model';

export interface StreamCallbacks {
  onMeta?: (threadId: string, title: string) => void;
  onToken: (token: string, threadId: string) => void;
  onDone?: (threadId: string) => void;
  onError?: (error: string) => void;
}

async function streamSSE(
  path: string,
  body: UserInput,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }
  if (!response.body) {
    throw new Error('Response body is empty');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;

      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;

      const event: StreamEvent = JSON.parse(jsonStr);
      if (event.type === 'meta') {
        callbacks.onMeta?.(event.thread_id, event.content);
      } else if (event.type === 'token') {
        callbacks.onToken(event.content, event.thread_id);
      } else if (event.type === 'error') {
        callbacks.onError?.(event.content);
      } else if (event.type === 'done') {
        callbacks.onDone?.(event.thread_id);
      }
    }
  }
}

const chatService = {
  load_conevrstaion: async (): Promise<{ conversation?: ThreadOut[] } | ThreadOut[]> => {
    const res = await apiClient.get(`${aiSeviceAPi}/conversation`);
    return res.data;
  },

  load_chat: async (
    thread_id: string,
    before?: string | null
  ): Promise<LoadMessagesResponse> => {
    const res = await apiClient.get<LoadMessagesResponse>(
      `${aiSeviceAPi}/chat/${thread_id}`,
      { params: before ? { before } : undefined }
    );
    return res.data;
  },

  streamNewChat: (
    userInput: UserInput,
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ) => streamSSE(`${aiSeviceAPi}/chat`, userInput, callbacks, signal),

  streamContinueChat: (
    thread_id: string,
    userInput: UserInput,
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ) => streamSSE(`${aiSeviceAPi}/chat/send/${thread_id}`, userInput, callbacks, signal),

  updateThreadTitle: async (
    thread_id: string,
    title: string
  ): Promise<ThreadOut> => {
    const res = await apiClient.patch<ThreadOut>(
      `${aiSeviceAPi}/conversation/${thread_id}`,
      { title }
    );
    return res.data;
  },

  deleteThread: async (thread_id: string): Promise<void> => {
    await apiClient.delete(`${aiSeviceAPi}/conversation/${thread_id}`);
  },
};

export default chatService;