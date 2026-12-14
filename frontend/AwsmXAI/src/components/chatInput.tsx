import { useEffect, useRef } from "react";
import type { DocumentOut } from "../types/document";
import {
  ArrowUpIcon,
  CloseIcon,
  FileTextIcon,
  PlusIcon,
  StopIcon,
} from "./icons";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isStreaming: boolean;
  documents: DocumentOut[];
  isUploading: boolean;
  onUploadFiles: (files: FileList) => void;
  onDeleteDocument: (docId: string) => void;
}

export default function ChatInput({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
  documents,
  isUploading,
  onUploadFiles,
  onDeleteDocument,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !isStreaming) {
        onSubmit();
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (value.trim() && !isStreaming) {
      onSubmit();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUploadFiles(e.target.files);
      e.target.value = "";
    }
  };

  return (
    <div className="chat-composer-wrap">
      {documents.length > 0 && (
        <div className="doc-chips-bar" aria-label="Uploaded documents">
          {documents.map((doc) => (
            <div key={doc.doc_id} className={`doc-chip status-${doc.status}`}>
              <FileTextIcon className="icon-14 doc-chip-icon" />
              <span className="doc-chip-name" title={doc.filename}>
                {doc.filename}
              </span>
              <span className="doc-chip-status">
                {doc.status === "processing" ? (
                  <>
                    <span className="doc-dot processing" />
                    <span>Indexing...</span>
                  </>
                ) : doc.status === "ready" ? (
                  <>
                    <span className="doc-dot ready" />
                    <span>
                      {doc.chunk_count > 0
                        ? `${doc.chunk_count} chunks`
                        : "Ready"}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="doc-dot failed" />
                    <span>Failed</span>
                  </>
                )}
              </span>
              <button
                type="button"
                className="doc-chip-remove"
                onClick={() => onDeleteDocument(doc.doc_id)}
                aria-label={`Remove ${doc.filename}`}
                title="Remove document"
              >
                <CloseIcon className="icon-12" />
              </button>
            </div>
          ))}
        </div>
      )}

      <form className="chat-composer" onSubmit={handleFormSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="sr-only"
          onChange={handleFileChange}
          aria-hidden="true"
          tabIndex={-1}
        />

        <button
          type="button"
          className={`attach-btn${isUploading ? " uploading" : ""}`}
          onClick={() => fileInputRef.current?.click()}
          disabled={isStreaming || isUploading}
          aria-label="Upload PDF document"
          title="Upload PDF document"
        >
          <PlusIcon className="icon-18" />
        </button>

        <textarea
          ref={textareaRef}
          className="chat-textarea"
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message AwsmXAI..."
          disabled={isStreaming}
        />
        {isStreaming ? (
          <button
            type="button"
            className="stop-btn"
            onClick={onStop}
            aria-label="Stop generating"
            title="Stop generating"
          >
            <StopIcon className="icon-14" />
          </button>
        ) : (
          <button
            type="submit"
            className="send-btn"
            disabled={!value.trim()}
            aria-label="Send message"
            title="Send message"
          >
            <ArrowUpIcon className="icon-16" />
          </button>
        )}
      </form>
      <p className="composer-hint">
        Press Enter to send, Shift + Enter for a new line · Click + to upload PDF
      </p>
    </div>
  );
}
