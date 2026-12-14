import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import chatService from "../service/chatService";
import documentService from "../service/documentService";
import type { MessageOut, ThreadOut } from "../types/chat";
import type { DocumentOut } from "../types/document";
import Sidebar from "../components/sidebar";
import ChatWindow from "../components/chatwindow";
import ChatInput from "../components/chatInput";
import ThemeToggle from "../components/themeToggle";
import { CloseIcon, MenuIcon } from "../components/icons";

export default function ChatPage() {
  const { user, logout } = useAuth();
  const { threadId: routeThreadId } = useParams<{ threadId?: string }>();
  const navigate = useNavigate();
  const activeThreadId = routeThreadId ?? null;

  const [threads, setThreads] = useState<ThreadOut[]>([]);
  const [messages, setMessages] = useState<MessageOut[]>([]);
  const [lastCreatedAt, setLastCreatedAt] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [loadingOlder, setLoadingOlder] = useState<boolean>(false);

  const [input, setInput] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  const [documents, setDocuments] = useState<DocumentOut[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);
  const skipNextLoadRef = useRef<boolean>(false);

  const fetchThreads = async () => {
    try {
      const data = await chatService.load_conevrstaion();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data.conversation)
          ? data.conversation
          : [];
      setThreads(list);
    } catch {
      // Keep existing threads if refresh fails
    }
  };

  useEffect(() => {
    let active = true;
    chatService
      .load_conevrstaion()
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.conversation)
            ? data.conversation
            : [];
        setThreads(list);
      })
      .catch(() => {
        // Keep existing threads if initial load fails
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeThreadId) {
      return;
    }

    if (skipNextLoadRef.current) {
      skipNextLoadRef.current = false;
      return;
    }

    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const loadInitialMessages = (attempt = 0) => {
      chatService
        .load_chat(activeThreadId)
        .then((data) => {
          if (!active) return;
          const loaded = data.message ?? data.messages ?? [];
          setMessages(loaded);
          setLastCreatedAt(data.pagination?.last_created_at ?? null);
          setHasMore(Boolean(data.pagination?.has_more));

          // If the user refreshed mid-stream, the backend's finally block may
          // still be committing the assistant message to the DB.
          const lastMsg = loaded[loaded.length - 1];
          if (lastMsg?.role === "user" && attempt < 4) {
            retryTimer = setTimeout(() => {
              if (active) loadInitialMessages(attempt + 1);
            }, 1200);
          }
        })
        .catch(() => {
          if (active) setError("Failed to load conversation");
        });
    };

    loadInitialMessages();

    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [activeThreadId]);

  // Load documents for the active thread (or user-level docs on new chat)
  useEffect(() => {
    let active = true;
    documentService
      .list(activeThreadId)
      .then((docs) => {
        if (active) setDocuments(docs);
      })
      .catch(() => {
        // Ignore document list errors silently on initial load
      });
    return () => {
      active = false;
    };
  }, [activeThreadId]);

  // Poll indexing status for any processing documents
  useEffect(() => {
    const pending = documents.filter((d) => d.status === "processing");
    if (pending.length === 0) return;

    let active = true;
    const timer = setInterval(async () => {
      const results = await Promise.allSettled(
        pending.map((d) => documentService.getStatus(d.doc_id))
      );
      if (!active) return;

      setDocuments((prev) =>
        prev.map((doc) => {
          const idx = pending.findIndex((p) => p.doc_id === doc.doc_id);
          if (idx === -1) return doc;
          const res = results[idx];
          return res.status === "fulfilled" ? res.value : doc;
        })
      );
    }, 2000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [documents]);

  const handleLoadOlder = async () => {
    if (!activeThreadId || !hasMore || !lastCreatedAt || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const data = await chatService.load_chat(activeThreadId, lastCreatedAt);
      const older = data.message ?? data.messages ?? [];
      setMessages((prev) => [...older, ...prev]);
      setLastCreatedAt(data.pagination?.last_created_at ?? null);
      setHasMore(Boolean(data.pagination?.has_more));
    } catch {
      setError("Failed to load older messages");
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleSelectThread = (threadId: string) => {
    if (threadId === activeThreadId) return;
    abortRef.current?.abort();
    setIsStreaming(false);
    setError(null);
    navigate(`/chat/${threadId}`);
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages([]);
    setLastCreatedAt(null);
    setHasMore(false);
    setError(null);
    setSidebarOpen(false);
    navigate("/chat");
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
  };

  const handleRenameThread = async (threadId: string, newTitle: string) => {
    try {
      const updated = await chatService.updateThreadTitle(threadId, newTitle);
      setThreads((prev) =>
        prev.map((t) => (t.id === threadId ? updated : t))
      );
    } catch {
      setError("Failed to rename conversation");
    }
  };

  const handleDeleteThread = async (threadId: string) => {
    try {
      await chatService.deleteThread(threadId);
      setThreads((prev) => prev.filter((t) => t.id !== threadId));
      if (threadId === activeThreadId) {
        abortRef.current?.abort();
        setIsStreaming(false);
        setMessages([]);
        setLastCreatedAt(null);
        setHasMore(false);
        navigate("/chat", { replace: true });
      }
    } catch {
      setError("Failed to delete conversation");
    }
  };

  const handleUploadFiles = async (fileList: FileList) => {
    const files = Array.from(fileList);
    const pdfs = files.filter((f) => f.name.toLowerCase().endsWith(".pdf"));

    if (pdfs.length !== files.length) {
      setError("Only PDF files are supported.");
      if (pdfs.length === 0) return;
    }

    setIsUploading(true);
    try {
      const results = await Promise.allSettled(
        pdfs.map((file) => documentService.upload(file, activeThreadId))
      );

      const uploaded: DocumentOut[] = [];
      let failedCount = 0;

      for (const res of results) {
        if (res.status === "fulfilled") {
          uploaded.push({
            doc_id: res.value.doc_id,
            thread_id: activeThreadId,
            filename: res.value.filename,
            status: res.value.status,
            chunk_count: 0,
          });
        } else {
          failedCount++;
        }
      }

      if (uploaded.length > 0) {
        setDocuments((prev) => {
          const merged = [...uploaded, ...prev];
          const seen = new Set<string>();
          return merged.filter((d) => {
            if (seen.has(d.doc_id)) return false;
            seen.add(d.doc_id);
            return true;
          });
        });
      }
      if (failedCount > 0) {
        setError(
          failedCount === 1
            ? "Failed to upload document."
            : `Failed to upload ${failedCount} documents.`
        );
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      await documentService.remove(docId);
      setDocuments((prev) => prev.filter((d) => d.doc_id !== docId));
    } catch {
      setError("Failed to delete document");
    }
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isStreaming) return;

    setError(null);
    setInput("");
    setIsStreaming(true);

    const userMsg: MessageOut = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      checkpoint: null,
    };
    const aiMsgId = crypto.randomUUID();
    const aiMsg: MessageOut = {
      id: aiMsgId,
      role: "assistant",
      content: "",
      thinking: "",
      checkpoint: null,
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);

    const controller = new AbortController();
    abortRef.current = controller;
    let createdNewThread = false;

    const ensureThreadNavigated = (threadId: string) => {
      if (!activeThreadId && !createdNewThread && threadId) {
        createdNewThread = true;
        skipNextLoadRef.current = true;
        navigate(`/chat/${threadId}`, { replace: true });
        fetchThreads();
      }
    };

    const callbacks = {
      onThinking: (thinkingToken: string, threadId: string) => {
        ensureThreadNavigated(threadId);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? { ...m, thinking: (m.thinking ?? "") + thinkingToken }
              : m
          )
        );
      },
      onToken: (token: string, threadId: string) => {
        ensureThreadNavigated(threadId);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId ? { ...m, content: m.content + token } : m
          )
        );
      },
      onDone: (threadId: string) => {
        if (!activeThreadId && !createdNewThread && threadId) {
          createdNewThread = true;
          skipNextLoadRef.current = true;
          navigate(`/chat/${threadId}`, { replace: true });
        }
        fetchThreads();
      },
      onError: (errMsg: string) => {
        setError(errMsg);
      },
    };

    const attachedFiles =
      documents.length > 0
        ? documents.map((d) => ({
            doc_id: d.doc_id,
            filename: d.filename,
            status: d.status,
            chunk_count: d.chunk_count,
          }))
        : undefined;

    try {
      if (activeThreadId) {
        await chatService.streamContinueChat(
          activeThreadId,
          { message: text, role: "user", attached_files: attachedFiles },
          callbacks,
          controller.signal
        );
      } else {
        await chatService.streamNewChat(
          { message: text, role: "user", attached_files: attachedFiles },
          callbacks,
          controller.signal
        );
      }
    } catch (err: unknown) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError(err instanceof Error ? err.message : "Streaming failed");
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const activeThread = threads.find((t) => t.id === activeThreadId);

  return (
    <div className="chat-layout">
      <Sidebar
        user={user}
        threads={threads}
        activeThreadId={activeThreadId}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectThread={handleSelectThread}
        onRenameThread={handleRenameThread}
        onDeleteThread={handleDeleteThread}
        onLogout={logout}
      />

      <main className="chat-main">
        <header className="chat-topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <MenuIcon className="icon-18" />
          </button>
          <span className="chat-topbar-title">
            {activeThread?.title ?? "New Chat"}
          </span>
          <div className="chat-topbar-actions">
            <span className="chat-topbar-badge">
              <span className="status-dot" />
              Ollama connected
            </span>
            <ThemeToggle />
          </div>
        </header>

        <ChatWindow
          messages={messages}
          isStreaming={isStreaming}
          hasMore={hasMore}
          loadingOlder={loadingOlder}
          onLoadOlder={handleLoadOlder}
          onSelectStarter={(prompt) => sendMessage(prompt)}
        />

        {error && (
          <div className="chat-error-banner" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="chat-error-dismiss"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
            >
              <CloseIcon className="icon-14" />
            </button>
          </div>
        )}

        <ChatInput
          value={input}
          onChange={setInput}
          onSubmit={() => sendMessage(input)}
          onStop={handleStop}
          isStreaming={isStreaming}
          documents={documents}
          isUploading={isUploading}
          onUploadFiles={handleUploadFiles}
          onDeleteDocument={handleDeleteDocument}
        />
      </main>
    </div>
  );
}
