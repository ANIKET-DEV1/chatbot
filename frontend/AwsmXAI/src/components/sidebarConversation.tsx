import type { ThreadOut } from "../types/chat";

interface SidebarConversationProps {
  thread: ThreadOut;
  isActive: boolean;
  onSelect: (threadId: string) => void;
}

export default function SidebarConversation({
  thread,
  isActive,
  onSelect,
}: SidebarConversationProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(thread.id)}
      className={`thread-item${isActive ? " active" : ""}`}
      title={thread.title}
    >
      <span className="thread-title">{thread.title || "Untitled chat"}</span>
    </button>
  );
}
