import { useEffect, useId, useRef, useState } from "react";
import mermaid from "mermaid";
import { useTheme } from "../context/themeContext";
import {
  CheckIcon,
  CodeIcon,
  CopyIcon,
  DownloadIcon,
  LayersIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "./icons";

interface MermaidDiagramProps {
  chart: string;
  isStreaming: boolean;
  isClosed: boolean;
}

interface HoverTooltip {
  text: string;
  x: number;
  y: number;
}

/**
 * Normalizes LLM-generated Mermaid syntax before rendering:
 * 1. Quotes unquoted node labels containing parentheses/braces (e.g. A[App (Web)] -> A["App (Web)"]).
 * 2. Replaces hardcoded `style` / `classDef` fill & text colors with theme-safe accent
 *    tints so highlighted boxes are always high-contrast in both Dark and Light themes.
 */
function sanitizeMermaidChart(raw: string, isDark: boolean): string {
  const accentStyle = isDark
    ? "fill:#222738,stroke:#8B9CFF,stroke-width:2px,color:#ECEEF1"
    : "fill:#EEF0FF,stroke:#4F5FE0,stroke-width:2px,color:#1A1B1E";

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
      /^(\s*(?:classDef|style)\s+\S+\s+)(.+)$/gm,
      (full, prefix: string, styles: string) => {
        if (/fill\s*:/i.test(styles)) {
          return `${prefix}${accentStyle};`;
        }
        return full;
      }
    );
}

function extractNodeLabel(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const nodeEl = target.closest(".node, .cluster");
  if (!nodeEl) return null;

  const labelEl =
    nodeEl.querySelector(".nodeLabel, .cluster-label, .label, text") ?? nodeEl;
  const text = (labelEl.textContent ?? "").replace(/\s+/g, " ").trim();
  return text || null;
}

export default function MermaidDiagram({
  chart,
  isStreaming,
  isClosed,
}: MermaidDiagramProps) {
  const { theme } = useTheme();
  const rawId = useId();
  const renderId = `mermaid-${rawId.replace(/[:]/g, "")}`;
  const cardRef = useRef<HTMLDivElement | null>(null);

  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [tooltip, setTooltip] = useState<HoverTooltip | null>(null);

  const readyToRender = !isStreaming && isClosed && chart.trim().length > 0;

  useEffect(() => {
    if (!readyToRender) return;

    let active = true;
    const isDark = theme === "dark";

    mermaid.initialize({
      startOnLoad: false,
      suppressErrorRendering: true,
      theme: "base",
      securityLevel: "strict",
      fontFamily: "Inter, system-ui, sans-serif",
      flowchart: {
        htmlLabels: false,
        useMaxWidth: false,
        curve: "basis",
        nodeSpacing: 48,
        rankSpacing: 58,
        padding: 18,
      },
      sequence: { useMaxWidth: false },
      er: { useMaxWidth: false },
      class: { useMaxWidth: false },
      state: { useMaxWidth: false },
      gantt: { useMaxWidth: false },
      themeVariables: isDark
        ? {
            darkMode: true,
            fontSize: "14px",
            background: "#131518",
            primaryColor: "#1F2328",
            primaryTextColor: "#ECEEF1",
            primaryBorderColor: "#8B9CFF",
            lineColor: "#9AA1AB",
            secondaryColor: "#1A1D21",
            tertiaryColor: "#0E0F11",
            clusterBkg: "#15181D",
            clusterBorder: "#2E343D",
            edgeLabelBackground: "#131518",
            nodeTextColor: "#ECEEF1",
          }
        : {
            darkMode: false,
            fontSize: "14px",
            background: "#FAFAF9",
            primaryColor: "#FFFFFF",
            primaryTextColor: "#1A1B1E",
            primaryBorderColor: "#4F5FE0",
            lineColor: "#5F636B",
            secondaryColor: "#F2F2F0",
            tertiaryColor: "#E3E3E0",
            clusterBkg: "#F4F4F2",
            clusterBorder: "#D4D4CF",
            edgeLabelBackground: "#FAFAF9",
            nodeTextColor: "#1A1B1E",
          },
    });

    mermaid
      .render(renderId, sanitizeMermaidChart(chart.trim(), isDark))
      .then((result) => {
        if (!active) return;
        setSvg(result.svg);
        setError(null);
      })
      .catch((err: unknown) => {
        document.getElementById(`d${renderId}`)?.remove();
        if (!active) return;
        setSvg("");
        setError(
          err instanceof Error ? err.message : "Unable to render diagram"
        );
      });

    return () => {
      active = false;
      document.getElementById(`d${renderId}`)?.remove();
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

  const handleDownloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "diagram.svg";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const label = extractNodeLabel(e.target);
    if (!label || !cardRef.current) {
      if (tooltip) setTooltip(null);
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    setTooltip({
      text: label,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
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
    <div ref={cardRef} className="mermaid-card">
      <div className="mermaid-header">
        <span className="mermaid-title">
          <LayersIcon className="icon-13 mermaid-title-icon" />
          <span>Diagram</span>
        </span>

        <div className="mermaid-actions">
          {!showCode && !error && (
            <div className="mermaid-zoom-group" role="group" aria-label="Zoom">
              <button
                type="button"
                className="mermaid-tool-btn"
                onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                title="Zoom out"
                aria-label="Zoom out"
              >
                <ZoomOutIcon className="icon-13" />
              </button>
              <button
                type="button"
                className="mermaid-zoom-reset"
                onClick={() => setZoom(1)}
                title="Reset zoom"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                className="mermaid-tool-btn"
                onClick={() => setZoom((z) => Math.min(2, +(z + 0.25).toFixed(2)))}
                title="Zoom in"
                aria-label="Zoom in"
              >
                <ZoomInIcon className="icon-13" />
              </button>
            </div>
          )}

          {svg && !error && (
            <button
              type="button"
              className="mermaid-tool-btn"
              onClick={handleDownloadSvg}
              title="Download SVG"
              aria-label="Download SVG"
            >
              <DownloadIcon className="icon-13" />
            </button>
          )}

          <button
            type="button"
            className="mermaid-tool-btn"
            onClick={() => setShowCode((prev) => !prev)}
            title={showCode ? "View diagram" : "View source code"}
          >
            <CodeIcon className="icon-13" />
            <span>{showCode ? "Diagram" : "Code"}</span>
          </button>

          <button
            type="button"
            className="mermaid-tool-btn"
            onClick={handleCopy}
            title="Copy Mermaid code"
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
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setTooltip(null)}
        >
          <div
            className="mermaid-svg-stage"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: "top left",
            }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      )}

      {tooltip && !showCode && !error && (
        <div
          className="mermaid-tooltip"
          style={{
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
          }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
