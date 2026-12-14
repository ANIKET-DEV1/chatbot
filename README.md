# AwsmXAI

A **local-first, privacy-focused AI workspace** where you can chat with open-source models via **Ollama**, query your own PDFs with **local RAG**, and pull real-time information with **web search**—all wrapped in a modern Dark/Light interface.

---

## Key Features

- **100% Local Open-Source Models (Ollama)**
  - Run models like **Qwen 3**, **Llama 3.2**, or **DeepSeek** locally with zero external LLM API keys required.
  - Real-time **Server-Sent Events (SSE)** token streaming with instant stop control.
- **Reasoning / Thinking UI**
  - Displays live model reasoning (`reasoning_content` / `<think>` blocks) in a collapsible **Thought process** panel that auto-expands while thinking and collapses once the final answer begins.
- **Local PDF RAG (Retrieval-Augmented Generation)**
  - Upload one or multiple PDFs directly from the chat composer (`+` button).
  - Background ingestion chunks and embeds documents into a local **ChromaDB** vector store (`chroma_db/`).
  - Live indexing status chips (`Indexing...` → `N chunks` → `Failed`) and one-click document removal.
  - Automatically injects a hidden `[Attached files: ...]` manifest into the LLM context so the model knows which documents are available and calls `search_documents` with filename/page citations.
- **Live Web Search**
  - Built-in DuckDuckGo search tool (`web_search` via `ddgs`) triggered automatically when up-to-date or external information is needed.
- **Rich Response Rendering**
  - **Interactive Mermaid Diagrams:** Full-size horizontal/vertical scrolling, zoom (`50%–200%`), hover tooltips showing full node names, SVG export, and raw code toggle.
  - **GFM Tables & Callouts:** Horizontally scrollable tables, `<note>` / `<tip>` / `<warning>` / `<important>` callout blocks, syntax-highlighted code blocks with copy, and one-click response copying.
- **Auth & Persistent Threads**
  - Landing page, split-screen Login/Register pages, JWT authentication via `HttpOnly` cookies, and persistent SQLite conversation + LangGraph checkpoint storage.
  - Built-in **Dark (default)** and **Light** themes.

---

## Architecture

```mermaid
flowchart LR
    Client["React + TypeScript + Vite (localhost:5173)"] -->|/api proxy| API["FastAPI Backend (127.0.0.1:8080)"]
    API --> Auth["JWT HttpOnly Auth + SQLite (chatbot.db)"]
    API --> Agent["LangGraph ChatAgent (checkpoint.db)"]
    Agent --> Ollama["Local Ollama (Chat + Embeddings)"]
    Agent --> WebSearch["DuckDuckGo Web Search"]
    Agent --> VectorDB["Local ChromaDB (chroma_db/)"]
    API --> Docs["PDF Ingestion Pipeline (storage/)"]
    Docs --> Ollama
    Docs --> VectorDB
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, React Router, Axios, Mermaid
- **Backend:** FastAPI, LangGraph, LangChain (`langchain-ollama`), SQLAlchemy (async + `aiosqlite`), Pydantic Settings
- **Vector Store & Search:** ChromaDB (`chroma_db/`), DuckDuckGo (`ddgs`)
- **Local Inference:** Ollama (`http://localhost:11434`)

---

## Project Structure

```text
chatbot/
├── main.py                      # Uvicorn entry point (127.0.0.1:8080)
├── .env.example                 # Environment variable template
├── backend/
│   ├── app.py                   # FastAPI app, CORS, LangGraph lifespan
│   ├── ai/
│   │   ├── graph/               # LangGraph agent, nodes, state
│   │   ├── rag/                 # PDF ingestion & Chroma vector store
│   │   ├── tools/               # web_search & document tools
│   │   ├── llm.py               # Ollama chat & embedding factory
│   │   └── prompts.py           # System, title, and tool prompts
│   ├── config/                  # Settings & auth dependencies
│   ├── database/                # Async SQLite engine & session
│   ├── models/                  # User, Thread, Message, Document models
│   ├── repository/              # DB queries for auth, chat, documents
│   ├── router/                  # /api/auth, /api/model, /api/docs
│   ├── schemas/                 # Pydantic request/response schemas
│   ├── security/                # Password hashing & JWT cookies
│   └── service/                 # Streaming & document background tasks
└── frontend/
    └── AwsmXAI/
        ├── index.html
        ├── vite.config.ts       # /api proxy -> http://127.0.0.1:8080
        └── src/
            ├── components/      # ChatWindow, ChatInput, MessageBubble,
            │                    # MarkdownRenderer, MermaidDiagram, Sidebar
            ├── context/         # AuthContext, ThemeContext
            ├── pages/           # LandingPage, LoginPage, RegisterPage, ChatPage
            ├── service/         # authService, chatService, documentService
            └── types/           # TypeScript interfaces
```

---

## Prerequisites

- **Python** 3.11+
- **Node.js** 18+ and **npm**
- **Ollama** installed and running locally ([ollama.com](https://ollama.com))

Pull a local chat model and an embedding model in Ollama:

```bash
ollama pull qwen3:8b
ollama pull nomic-embed-text
```

---

## Setup & Running Locally

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in the project root and fill in your values:

```env
DB_URL="sqlite+aiosqlite:///./chatbot.db"
MODEL_URL="http://localhost:11434"
MODEL="qwen3:8b"
EMBED_MODEL="nomic-embed-text"
SECRET_KEY="replace-with-a-strong-random-secret"
ALGORITHM="HS256"
ACCESS_TOKEN_EXPIRE_MINUTE=10080
ALLOW_ORIGIN="http://localhost:5173"
```

### 2. Start the Backend

From the project root (`chatbot/`):

```bash
# Activate your Python virtual environment
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

# Run FastAPI via uvicorn on http://127.0.0.1:8080
python main.py
```

### 3. Start the Frontend

In a second terminal:

```bash
cd frontend/AwsmXAI
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies all `/api/*` requests to `http://127.0.0.1:8080`.

---

## API Overview

| Group | Endpoint | Description |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Create a new user account |
| | `POST /api/auth/login` | Authenticate and set `HttpOnly` JWT cookie |
| | `GET /api/auth/get_me` | Get current authenticated user |
| | `POST /api/auth/logout` | Clear auth cookie |
| **Chat** | `POST /api/model/chat` | Start a new thread and stream SSE response |
| | `POST /api/model/chat/send/{thread_id}` | Continue thread and stream SSE response |
| | `GET /api/model/conversation` | List user conversation threads |
| | `GET /api/model/chat/{thread_id}` | Load paginated messages for a thread |
| | `PATCH /api/model/conversation/{thread_id}` | Rename a thread |
| | `DELETE /api/model/conversation/{thread_id}` | Delete a thread and its checkpoints |
| **Docs (RAG)** | `POST /api/docs/upload` | Upload PDF and index in background (`202`) |
| | `GET /api/docs/` | List uploaded documents (optional `thread_id`) |
| | `GET /api/docs/{doc_id}` | Check document indexing status & chunk count |
| | `DELETE /api/docs/{doc_id}` | Delete document from DB, disk, and vector store |
