import { useState, type ReactNode } from "react";
import type { MessageOut } from "../types/chat";
import {
  BrainIcon,
  BrandMark,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
} from "./icons";

interface MessageBubbleProps {
  message: MessageOut;
  isStreaming: boolean;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span>{language || "code"}</span>
        <button type="button" className="copy-code-btn" onClick={handleCopy}>
          {copied ? (
            <>
              <CheckIcon className="icon-12" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <CopyIcon className="icon-12" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInlineFormatting(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code key={idx} className="inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function renderAssistantContent(content: string): ReactNode[] {
  const segments = content.split(/(```[\w-]*\n[\s\S]*?```)/g);
  return segments.map((segment, idx) => {
    const match = segment.match(/^```([\w-]*)\n([\s\S]*?)```$/);
    if (match) {
      return <CodeBlock key={idx} language={match[1]} code={match[2]} />;
    }
    if (!segment) return null;
    return (
      <span key={idx} className="message-text">
        {renderInlineFormatting(segment)}
      </span>
    );
  });
}

function ThinkingBlock({
  thinking,
  isActivelyThinking,
}: {
  thinking: string;
  isActivelyThinking: boolean;
}) {
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const isOpen = manualOpen ?? isActivelyThinking;

  return (
    <div className={`thinking-block${isActivelyThinking ? " active" : ""}`}>
      <button
        type="button"
        className="thinking-toggle"
        onClick={() => setManualOpen((prev) => !(prev ?? isActivelyThinking))}
        aria-expanded={isOpen}
      >
        <span className="thinking-toggle-left">
          <BrainIcon className="icon-14 thinking-icon" />
          <span className="thinking-label">
            {isActivelyThinking ? "Thinking..." : "Thought process"}
          </span>
          {isActivelyThinking && <span className="thinking-pulse" />}
        </span>
        <ChevronDownIcon
          className={`icon-14 thinking-chevron${isOpen ? " open" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="thinking-body">
          <div className="thinking-content">{thinking}</div>
        </div>
      )}
    </div>
  );
}

export default function MessageBubble({
  message,
  isStreaming,
}: MessageBubbleProps) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="message-row user">
        <div className="message-bubble user">{message.content}</div>
      </div>
    );
  }

  const hasThinking = Boolean(message.thinking && message.thinking.length > 0);
  const isActivelyThinking = isStreaming && !message.content;

  return (
    <div className="message-row assistant">
      <div className="assistant-avatar" aria-hidden="true">
        <BrandMark className="icon-14" />
      </div>
      <div className="message-bubble assistant">
        {hasThinking && (
          <ThinkingBlock
            thinking={message.thinking!}
            isActivelyThinking={isActivelyThinking}
          />
        )}

        {message.content ? (
          renderAssistantContent(message.content)
        ) : isStreaming && !hasThinking ? (
          <div className="typing-dots" aria-label="Thinking">
            <span />
            <span />
            <span />
          </div>
        ) : null}
      </div>
    </div>
  );
}
