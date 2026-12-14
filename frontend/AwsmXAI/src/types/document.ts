export type DocumentStatus = "processing" | "ready" | "failed";

export interface DocumentOut {
  doc_id: string;
  thread_id: string | null;
  filename: string;
  status: DocumentStatus;
  chunk_count: number;
  created_at?: string;
}

export interface DocumentUploadResponse {
  doc_id: string;
  filename: string;
  status: DocumentStatus;
}
