import { useEffect, useRef } from "react";
import type { MessageOut } from "../types/chat";
import MessageBubble from "./messageBubble";

const STARTER_PROMPTS = [
  "Explain how async/await works in Python with an example",
  "Help me debug a React useEffect infinite loop",
  "Write a SQL query to find duplicate records in a table",
  "Summarize the pros and cons of REST vs GraphQL",
];

interface ChatWindowProps {
  messages: MessageOut[];
  isStreaming: boolean;
  hasMore: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  onSelectStarter: (prompt: string) => void;
}

export default function ChatWindow({
  messages,
  isStreaming,
  hasMore,
  loadingOlder,
  onLoadOlder,
  onSelectStarter,
}: ChatWindowProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef<boolean>(true);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    isNearBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 120;

    if (el.scrollTop === 0 && hasMore && !loadingOlder) {
      onLoadOlder();
    }
  };

  useEffect(() => {
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  return (
    <div ref={containerRef} className="chat-window" onScroll={handleScroll}>
      <div className="chat-window-inner">
        {hasMore && (
          <div className="load-older-wrap">
            <button
              type="button"
              className="load-older-btn"
              onClick={onLoadOlder}
              disabled={loadingOlder}
            >
              {loadingOlder ? "Loading older messages..." : "Load older messages"}
            </button>
          </div>
        )}

        {messages.length === 0 ? (
          <div className="chat-empty-state">
            <div className="empty-icon">A</div>
            <h2>How can I help you today?</h2>
            <p>
              Ask a question, paste code to review, or pick a prompt below to
              start a conversation.
            </p>
            <div className="starter-grid">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="starter-card"
                  onClick={() => onSelectStarter(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isStreaming={isStreaming && idx === messages.length - 1}
            />
          ))
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
