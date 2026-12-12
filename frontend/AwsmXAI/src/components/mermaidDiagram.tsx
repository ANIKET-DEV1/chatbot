import { useEffect, useId, useState } from "react";
import mermaid from "mermaid";
import { useTheme } from "../context/themeContext";
import { CheckIcon, CodeIcon, CopyIcon } from "./icons";

interface MermaidDiagramProps {
  chart: string;
  isStreaming: boolean;
  isClosed: boolean;
}

/**
 * Normalizes LLM-generated Mermaid syntax before rendering:
 * 1. Quotes unquoted node labels containing parentheses/braces (e.g. A[App (Web)] -> A["App (Web)"]).
 * 2. Ensures `classDef` rules with `fill:` also set a readable `color:` if missing,
 *    preventing light-text-on-light-fill in dark mode.
 */
function sanitizeMermaidChart(raw: string): string {
  return raw
    .replace(
      /(\b[A-Za-z0-9_-]+)\[([^\]"\n]+)\]/g,
      (full, id: string, label: string) => {
        if (/[(){}]/.test(label)) {
          return `${id}["${label.replace(/"/g, "'")}"]`;
        }
        return full;
      }
    )
    .replace(
      /^(\s*classDef\s+\S+\s+)(.+)$/gm,
      (full, prefix: string, styles: string) => {
        if (/fill\s*:/i.test(styles) && !/\bcolor\s*:/i.test(styles)) {
          const clean = styles.trim().replace(/;$/, "");
          return `${prefix}${clean},color:#1A1B1E;`;
        }
        return full;
      }
    );
}

export default function MermaidDiagram({
  chart,
  isStreaming,
  isClosed,
}: MermaidDiagramProps) {
  const { theme } = useTheme();
  const rawId = useId();
  const renderId = `mermaid-${rawId.replace(/[:]/g, "")}`;

  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const readyToRender = !isStreaming && isClosed && chart.trim().length > 0;

  useEffect(() => {
    if (!readyToRender) return;

    let active = true;
    const isDark = theme === "dark";

    mermaid.initialize({
      startOnLoad: false,
      theme: "base",
      securityLevel: "strict",
      fontFamily: "Inter, system-ui, sans-serif",
      themeVariables: isDark
        ? {
            darkMode: true,
            background: "#131518",
            primaryColor: "#1F2328",
            primaryTextColor: "#ECEEF1",
            primaryBorderColor: "#8B9CFF",
            lineColor: "#9AA1AB",
            secondaryColor: "#1A1D21",
            tertiaryColor: "#0E0F11",
            edgeLabelBackground: "#131518",
            nodeTextColor: "#ECEEF1",
          }
        : {
            darkMode: false,
            background: "#F2F2F0",
            primaryColor: "#FFFFFF",
            primaryTextColor: "#1A1B1E",
            primaryBorderColor: "#4F5FE0",
            lineColor: "#5F636B",
            secondaryColor: "#FAFAF9",
            tertiaryColor: "#E3E3E0",
            edgeLabelBackground: "#F2F2F0",
            nodeTextColor: "#1A1B1E",
          },
    });

    mermaid
      .render(renderId, sanitizeMermaidChart(chart.trim()))
      .then((result) => {
        if (!active) return;
        setSvg(result.svg);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setSvg("");
        setError(
          err instanceof Error ? err.message : "Unable to render diagram"
        );
      });

    return () => {
      active = false;
    };
  }, [chart, readyToRender, renderId, theme]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(chart);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable
    }
  };

  if (!readyToRender) {
    return (
      <div className="mermaid-card">
        <div className="mermaid-header">
          <span className="mermaid-status">
            <span className="thinking-pulse" />
            Drawing diagram...
          </span>
        </div>
        <pre className="mermaid-raw">
          <code>{chart}</code>
        </pre>
      </div>
    );
  }

  return (
    <div className="mermaid-card">
      <div className="mermaid-header">
        <span className="mermaid-title">Mermaid Diagram</span>
        <div className="mermaid-actions">
          <button
            type="button"
            className="copy-code-btn"
            onClick={() => setShowCode((prev) => !prev)}
          >
            <CodeIcon className="icon-12" />
            <span>{showCode ? "Diagram" : "Code"}</span>
          </button>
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
      </div>

      {showCode || error ? (
        <>
          {error && (
            <div className="mermaid-error">
              Diagram syntax error: {error}
            </div>
          )}
          <pre className="mermaid-raw">
            <code>{chart}</code>
          </pre>
        </>
      ) : (
        <div
          className="mermaid-svg-wrap"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
    </div>
  );
}
