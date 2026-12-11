import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import ThemeToggle from "../components/themeToggle";
import {
  ArrowRightIcon,
  BoltIcon,
  BrandMark,
  CodeIcon,
  LayersIcon,
  MessageSquareIcon,
  ShieldIcon,
  SparkleIcon,
} from "../components/icons";

const CAPABILITIES = [
  {
    icon: BoltIcon,
    title: "Real-Time Streaming",
    description:
      "Token-by-token responses delivered over Server-Sent Events with instant stop control.",
  },
  {
    icon: LayersIcon,
    title: "Persistent Threads",
    description:
      "Every conversation is checkpointed and organized so you can pick up right where you left off.",
  },
  {
    icon: CodeIcon,
    title: "Developer-Grade Formatting",
    description:
      "Clean syntax blocks with one-click copy, inline code, and structured markdown output.",
  },
  {
    icon: ShieldIcon,
    title: "Private & Authenticated",
    description:
      "Protected workspace with JWT authentication, isolated user threads, and secure sessions.",
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="landing-page">
      <div className="landing-glow landing-glow-top" aria-hidden="true" />
      <div className="landing-glow landing-glow-bottom" aria-hidden="true" />

      {/* Navbar */}
      <header className="landing-nav-wrap">
        <nav className="landing-nav" aria-label="Primary">
          <Link to="/" className="brand-link">
            <span className="brand-badge">
              <BrandMark className="brand-svg" />
            </span>
            <span className="brand-name">AwsmXAI</span>
          </Link>

          <div className="landing-nav-links">
            <a href="#capabilities" className="nav-anchor">
              Capabilities
            </a>
            <a href="#preview" className="nav-anchor">
              Workspace
            </a>
            <a href="#security" className="nav-anchor">
              Security
            </a>
          </div>

          <div className="landing-nav-actions">
            <ThemeToggle />
            {user ? (
              <Link to="/chat" className="btn-nav-primary">
                Open Chat
                <ArrowRightIcon className="icon-14" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-nav-ghost">
                  Sign in
                </Link>
                <Link to="/register" className="btn-nav-primary">
                  Get started
                  <ArrowRightIcon className="icon-14" />
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Hero */}
      <main className="landing-main">
        <section className="hero-section">
          <div className="hero-pill">
            <SparkleIcon className="icon-14 hero-pill-icon" />
            <span>Streaming AI Workspace</span>
          </div>

          <h1 className="hero-title">
            Your intelligent partner for{" "}
            <span className="hero-title-gradient">
              code, reasoning, and clarity.
            </span>
          </h1>

          <p className="hero-subtitle">
            AwsmXAI combines fast token streaming, persistent conversation
            memory, and a distraction-free dark workspace built for deep work.
          </p>

          <div className="hero-actions">
            {user ? (
              <Link to="/chat" className="btn-hero-primary">
                Continue to Workspace
                <ArrowRightIcon className="icon-16" />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-hero-primary">
                  Start chatting free
                  <ArrowRightIcon className="icon-16" />
                </Link>
                <Link to="/login" className="btn-hero-secondary">
                  Sign in to account
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Product Preview */}
        <section id="preview" className="preview-section">
          <div className="preview-frame">
            <div className="preview-chrome">
              <div className="preview-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="preview-chrome-title">
                AwsmXAI — Async Python Architecture
              </div>
              <div className="preview-chrome-status">
                <span className="status-dot" />
                Ollama connected
              </div>
            </div>

            <div className="preview-body">
              <aside className="preview-sidebar" aria-hidden="true">
                <div className="preview-sidebar-btn">+ New Chat</div>
                <div className="preview-sidebar-label">Recent</div>
                <div className="preview-thread active">
                  <MessageSquareIcon className="icon-14" />
                  <span>Async Python Architecture</span>
                </div>
                <div className="preview-thread">
                  <MessageSquareIcon className="icon-14" />
                  <span>React useEffect Patterns</span>
                </div>
                <div className="preview-thread">
                  <MessageSquareIcon className="icon-14" />
                  <span>PostgreSQL Index Tuning</span>
                </div>
              </aside>

              <div className="preview-chat">
                <div className="preview-msg user">
                  How should I structure concurrent API calls in Python?
                </div>
                <div className="preview-msg assistant">
                  <div className="preview-avatar" aria-hidden="true">
                    <BrandMark className="icon-14" />
                  </div>
                  <div className="preview-msg-content">
                    <p>
                      Use <strong>asyncio.gather</strong> with a bounded
                      semaphore so you get high throughput without overwhelming
                      upstream rate limits:
                    </p>
                    <div className="preview-code">
                      <div className="preview-code-bar">python</div>
                      <pre>
                        <code>{`async def fetch_all(urls: list[str]):
    sem = asyncio.Semaphore(10)
    async with httpx.AsyncClient() as client:
        return await asyncio.gather(*(fetch(client, sem, u) for u in urls))`}</code>
                      </pre>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section id="capabilities" className="capabilities-section">
          <div className="section-header">
            <span className="section-eyebrow">Built for Focus</span>
            <h2 className="section-title">
              Everything you need in an AI workspace
            </h2>
            <p className="section-subtitle">
              Designed with the speed, clarity, and polish of modern AI
              assistants—without visual clutter.
            </p>
          </div>

          <div className="capabilities-grid" id="security">
            {CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="capability-card">
                  <div className="capability-icon">
                    <Icon className="icon-18" />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="bottom-cta-section">
          <div className="bottom-cta-card">
            <h2>Ready to start a conversation?</h2>
            <p>
              Create your account in seconds or sign in to access your saved
              threads.
            </p>
            <div className="hero-actions">
              <Link
                to={user ? "/chat" : "/register"}
                className="btn-hero-primary"
              >
                {user ? "Open Workspace" : "Create free account"}
                <ArrowRightIcon className="icon-16" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="brand-link">
            <span className="brand-badge small">
              <BrandMark className="icon-14" />
            </span>
            <span className="brand-name-muted">AwsmXAI</span>
          </div>
          <div className="landing-footer-links">
            <Link to="/login">Sign in</Link>
            <Link to="/register">Register</Link>
            <Link to="/chat">Workspace</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
