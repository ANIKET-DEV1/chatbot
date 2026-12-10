import type { UserResponse } from "../types/auth";
import type { ThreadOut } from "../types/chat";
import SidebarConversation from "./sidebarConversation";

interface SidebarProps {
  user: UserResponse | null;
  threads: ThreadOut[];
  activeThreadId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onNewChat: () => void;
  onSelectThread: (threadId: string) => void;
  onRenameThread: (threadId: string, newTitle: string) => Promise<void>;
  onDeleteThread: (threadId: string) => Promise<void>;
  onLogout: () => void;
}

export default function Sidebar({
  user,
  threads,
  activeThreadId,
  isOpen,
  onClose,
  onNewChat,
  onSelectThread,
  onRenameThread,
  onDeleteThread,
  onLogout,
}: SidebarProps) {
  const initial = user?.username?.charAt(0) ?? "U";

  return (
    <>
      <div
        className={`sidebar-backdrop${isOpen ? " open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar${isOpen ? " open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand-row">
            <div className="sidebar-brand">
              <div className="sidebar-logo">A</div>
              <span>AwsmXAI</span>
            </div>
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={onClose}
              aria-label="Close sidebar"
            >
              ×
            </button>
          </div>

          <button type="button" className="new-chat-btn" onClick={onNewChat}>
            <span>+</span>
            <span>New Chat</span>
          </button>
        </div>

        <div className="sidebar-threads">
          {threads.length > 0 ? (
            <>
              <div className="sidebar-section-label">Conversations</div>
              {threads.map((thread) => (
                <SidebarConversation
                  key={thread.id}
                  thread={thread}
                  isActive={thread.id === activeThreadId}
                  onSelect={(id) => {
                    onSelectThread(id);
                    onClose();
                  }}
                  onRename={onRenameThread}
                  onDelete={onDeleteThread}
                />
              ))}
            </>
          ) : (
            <div className="sidebar-empty">
              No conversations yet. Start a new chat!
            </div>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="user-badge">
            <div className="user-avatar">{initial}</div>
            <div className="user-meta">
              <span className="user-name">{user?.username ?? "User"}</span>
              {user?.email && <span className="user-email">{user.email}</span>}
            </div>
          </div>
          <button type="button" className="logout-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
