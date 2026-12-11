import { useEffect, useRef, useState } from "react";
import type { ThreadOut } from "../types/chat";
import { CheckIcon, CloseIcon, EditIcon, TrashIcon } from "./icons";

interface SidebarConversationProps {
  thread: ThreadOut;
  isActive: boolean;
  onSelect: (threadId: string) => void;
  onRename: (threadId: string, newTitle: string) => Promise<void>;
  onDelete: (threadId: string) => Promise<void>;
}

export default function SidebarConversation({
  thread,
  isActive,
  onSelect,
  onRename,
  onDelete,
}: SidebarConversationProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(thread.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const startEditing = (e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDelete(false);
    setDraftTitle(thread.title);
    setIsEditing(true);
  };

  const commitRename = async () => {
    const trimmed = draftTitle.trim();
    setIsEditing(false);
    if (!trimmed || trimmed === thread.title) {
      setDraftTitle(thread.title);
      return;
    }
    setBusy(true);
    try {
      await onRename(thread.id, trimmed);
    } finally {
      setBusy(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitRename();
    } else if (e.key === "Escape") {
      setIsEditing(false);
      setDraftTitle(thread.title);
    }
  };

  const handleConfirmDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setBusy(true);
    try {
      await onDelete(thread.id);
    } finally {
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  if (isEditing) {
    return (
      <div className={`thread-row${isActive ? " active" : ""}`}>
        <input
          ref={inputRef}
          type="text"
          className="thread-edit-input"
          value={draftTitle}
          onChange={(e) => setDraftTitle(e.target.value)}
          onBlur={commitRename}
          onKeyDown={handleKeyDown}
          maxLength={255}
          disabled={busy}
          aria-label="Edit conversation title"
        />
      </div>
    );
  }

  return (
    <div className={`thread-row${isActive ? " active" : ""}`}>
      <button
        type="button"
        onClick={() => onSelect(thread.id)}
        className="thread-item"
        title={thread.title}
        disabled={busy}
      >
        <span className="thread-title">{thread.title || "Untitled chat"}</span>
      </button>

      <div className={`thread-actions${confirmDelete ? " visible" : ""}`}>
        {confirmDelete ? (
          <>
            <button
              type="button"
              className="thread-action-btn danger"
              onClick={handleConfirmDelete}
              disabled={busy}
              aria-label="Confirm delete"
              title="Confirm delete"
            >
              <CheckIcon className="icon-13" />
            </button>
            <button
              type="button"
              className="thread-action-btn"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmDelete(false);
              }}
              disabled={busy}
              aria-label="Cancel delete"
              title="Cancel"
            >
              <CloseIcon className="icon-13" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="thread-action-btn"
              onClick={startEditing}
              disabled={busy}
              aria-label="Rename conversation"
              title="Rename"
            >
              <EditIcon className="icon-13" />
            </button>
            <button
              type="button"
              className="thread-action-btn danger"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmDelete(true);
              }}
              disabled={busy}
              aria-label="Delete conversation"
              title="Delete"
            >
              <TrashIcon className="icon-13" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
