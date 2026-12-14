export type MessageRole = "user" | "assistant" | "system" | "tool";

export type StreamEventType = "meta" | "token" |"thinking" | "error" | "done";

export interface StreamEvent {
  type: StreamEventType;
  content: string;
  thread_id: string;
}

export interface AttachedFileMeta {
  doc_id?: string;
  filename: string;
  status: string;
  chunk_count?: number;
}

export interface UserInput {
  message: string;
  role?: MessageRole | null;
  attached_files?: AttachedFileMeta[];
}

export interface ThreadOut {
  id: string;
  title: string;
}
export interface LoadThread{
  conversation?:[ThreadOut] 
}

export interface MessageOut {
  id: string;
  role: MessageRole;
  content: string;
  thinking?: string;
  checkpoint: string | null;
}

export interface LoadMessagesResponse {
  message?: MessageOut[];
  messages?: MessageOut[];
  pagination: {
    last_created_at: string | null;
    has_more: boolean;
  };
}