import apiClient, { base_url } from "./baseApi";
import type { DocumentOut, DocumentUploadResponse } from "../types/document";

const apiBase = base_url.replace(/\/+$/, "");
const docsApi = `${apiBase}/api/docs`;

const documentService = {
  upload: async (
    file: File,
    threadId?: string | null
  ): Promise<DocumentUploadResponse> => {
    const formData = new FormData();
    formData.append("file", file);
    if (threadId) {
      formData.append("thread_id", threadId);
    }

    const res = await apiClient.post<DocumentUploadResponse>(
      `${docsApi}/upload`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 60000,
      }
    );
    return res.data;
  },

  list: async (threadId?: string | null): Promise<DocumentOut[]> => {
    const res = await apiClient.get<DocumentOut[]>(`${docsApi}/`, {
      params: threadId ? { thread_id: threadId } : undefined,
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  getStatus: async (docId: string): Promise<DocumentOut> => {
    const res = await apiClient.get<DocumentOut>(`${docsApi}/${docId}`);
    return res.data;
  },

  remove: async (docId: string): Promise<void> => {
    await apiClient.delete(`${docsApi}/${docId}`);
  },
};

export default documentService;
