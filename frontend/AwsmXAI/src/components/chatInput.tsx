import { useEffect, useRef } from "react";
import { ArrowUpIcon, StopIcon } from "./icons";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isStreaming: boolean;
}

export default function ChatInput({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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

  return (
    <div className="chat-composer-wrap">
      <form className="chat-composer" onSubmit={handleFormSubmit}>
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
        Press Enter to send, Shift + Enter for a new line
      </p>
    </div>
  );
}
