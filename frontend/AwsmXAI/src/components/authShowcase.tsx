import { Link } from "react-router-dom";
import { BoltIcon, BrandMark, LayersIcon, ShieldIcon } from "./icons";

interface AuthShowcaseProps {
  headline: string;
  subtext: string;
}

export default function AuthShowcase({ headline, subtext }: AuthShowcaseProps) {
  return (
    <aside className="auth-showcase">
      <div className="auth-showcase-glow" aria-hidden="true" />

      <div className="auth-showcase-top">
        <Link to="/" className="brand-link">
          <span className="brand-badge">
            <BrandMark className="brand-svg" />
          </span>
          <span className="brand-name">AwsmXAI</span>
        </Link>
      </div>

      <div className="auth-showcase-body">
        <h2 className="auth-showcase-title">{headline}</h2>
        <p className="auth-showcase-sub">{subtext}</p>

        <ul className="auth-highlights">
          <li>
            <span className="auth-highlight-icon">
              <BoltIcon className="icon-16" />
            </span>
            <div>
              <strong>Instant Streaming</strong>
              <span>Live token-by-token responses with zero lag.</span>
            </div>
          </li>
          <li>
            <span className="auth-highlight-icon">
              <LayersIcon className="icon-16" />
            </span>
            <div>
              <strong>Persistent Memory</strong>
              <span>Pick up any thread seamlessly across sessions.</span>
            </div>
          </li>
          <li>
            <span className="auth-highlight-icon">
              <ShieldIcon className="icon-16" />
            </span>
            <div>
              <strong>Private Workspace</strong>
              <span>Your conversations stay isolated and secure.</span>
            </div>
          </li>
        </ul>
      </div>

      <div className="auth-showcase-footer">
        <Link to="/" className="auth-back-link">
          ← Back to home
        </Link>
      </div>
    </aside>
  );
}
