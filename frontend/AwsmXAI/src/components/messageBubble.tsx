import { useState } from "react";
import type { MessageOut } from "../types/chat";
import {
  BrainIcon,
  BrandMark,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
} from "./icons";
import MarkdownRenderer, { extractThinkTags } from "./markdownRenderer";

interface MessageBubbleProps {
  message: MessageOut;
  isStreaming: boolean;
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
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="message-row user">
        <div className="message-bubble user">{message.content}</div>
      </div>
    );
  }

  const { think: inlineThink, answer } = extractThinkTags(message.content);
  const combinedThinking = [message.thinking?.trim(), inlineThink]
    .filter(Boolean)
    .join("\n\n");

  const hasThinking = combinedThinking.length > 0;
  const hasAnswer = answer.length > 0;
  const isActivelyThinking = isStreaming && !hasAnswer;

  const handleCopyResponse = async () => {
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  return (
    <div className="message-row assistant">
      <div className="assistant-avatar" aria-hidden="true">
        <BrandMark className="icon-14" />
      </div>
      <div className="message-bubble assistant">
        {hasThinking && (
          <ThinkingBlock
            thinking={combinedThinking}
            isActivelyThinking={isActivelyThinking}
          />
        )}

        {hasAnswer ? (
          <>
            <MarkdownRenderer content={answer} isStreaming={isStreaming} />
            {!isStreaming && (
              <div className="message-actions">
                <button
                  type="button"
                  className="message-action-btn"
                  onClick={handleCopyResponse}
                  aria-label="Copy response"
                  title="Copy response"
                >
                  {copied ? (
                    <>
                      <CheckIcon className="icon-13" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon className="icon-13" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </>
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
