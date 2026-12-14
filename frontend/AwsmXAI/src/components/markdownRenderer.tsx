import { useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon } from "./icons";
import MermaidDiagram from "./mermaidDiagram";

export function CodeBlock({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span>{language || "code"}</span>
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
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

/**
 * Extracts Qwen3-style <think>...</think> blocks from content (including an
 * unclosed <think>... block while streaming) so they render in ThinkingBlock.
 */
export function extractThinkTags(raw: string): {
  think: string;
  answer: string;
} {
  if (!raw.includes("<think>")) {
    return { think: "", answer: raw };
  }

  const thinkParts: string[] = [];
  let remaining = raw.replace(/<think>([\s\S]*?)<\/think>/gi, (_, inner: string) => {
    const trimmed = inner.trim();
    if (trimmed) thinkParts.push(trimmed);
    return "";
  });

  // Handle unclosed <think> while streaming
  const openIdx = remaining.search(/<think>/i);
  if (openIdx !== -1) {
    const afterOpen = remaining.slice(openIdx + 7).trim();
    if (afterOpen) thinkParts.push(afterOpen);
    remaining = remaining.slice(0, openIdx);
  }

  return {
    think: thinkParts.join("\n\n"),
    answer: remaining.trimStart(),
  };
}

const APP_ROUTES = new Set(["/", "/login", "/register", "/chat"]);

function isSafeUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("mailto:")
  ) {
    return true;
  }
  return APP_ROUTES.has(trimmed) || trimmed.startsWith("/chat/");
}

function MarkdownImage({ alt, src }: { alt: string; src: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="md-image-fallback">
        <span>{alt || "Image"} could not be loaded</span>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="md-link"
        >
          Open link
        </a>
      </span>
    );
  }

  return (
    <span className="md-image-wrap">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="md-image"
        onError={() => setFailed(true)}
      />
    </span>
  );
}

export function renderInline(text: string): ReactNode[] {
  // Linear-time token matcher (no lookbehind backtracking):
  // `code`, <br>, ![alt](url), [label](url), ***bolditalic***, **bold**, *italic*, ~~strike~~
  const tokenRegex =
    /(`[^`\n]+`|<br\s*\/?>|!\[[^\]\n]*\]\([^)\s]+\)|\[[^\]\n]+\]\([^)\s]+\)|\*\*\*[^*\n]+\*\*\*|\*\*(?:[^*\n]|\*(?!\*))+\*\*|\*[^*\n]+\*|~~[^~\n]+~~)/gi;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code key={key++} className="inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (/^<br\s*\/?>$/i.test(token)) {
      nodes.push(<br key={key++} />);
    } else if (token.startsWith("![")) {
      const imgMatch = token.match(/^!\[([^\]\n]*)\]\(([^)\s]+)\)$/);
      if (imgMatch && (imgMatch[2].startsWith("https://") || imgMatch[2].startsWith("http://"))) {
        nodes.push(
          <MarkdownImage key={key++} alt={imgMatch[1]} src={imgMatch[2]} />
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]\n]+)\]\(([^)\s]+)\)$/);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        nodes.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="md-link"
          >
            {linkMatch[1]}
          </a>
        );
      } else if (linkMatch) {
        nodes.push(
          <span
            key={key++}
            className="md-broken-link"
            title={`Unavailable relative URL: ${linkMatch[2]}`}
          >
            {linkMatch[1]}
          </span>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("***") && token.endsWith("***")) {
      nodes.push(
        <strong key={key++}>
          <em>{renderInline(token.slice(3, -3))}</em>
        </strong>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(<strong key={key++}>{renderInline(token.slice(2, -2))}</strong>);
    } else if (token.startsWith("*") && token.endsWith("*")) {
      const inner = token.slice(1, -1);
      if (inner.startsWith(" ") || inner.endsWith(" ")) {
        nodes.push(token);
      } else {
        nodes.push(<em key={key++}>{inner}</em>);
      }
    } else if (token.startsWith("~~") && token.endsWith("~~")) {
      nodes.push(<del key={key++}>{token.slice(2, -2)}</del>);
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

type Alignment = "left" | "center" | "right";

function parseTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line: string): Alignment[] | null {
  const trimmed = line.trim();
  if (!trimmed.includes("|") && !trimmed.includes("-")) return null;
  const cells = parseTableRow(trimmed);
  if (cells.length === 0) return null;

  const alignments: Alignment[] = [];
  for (const cell of cells) {
    if (!/^:?-{3,}:?$/.test(cell)) return null;
    if (cell.startsWith(":") && cell.endsWith(":")) {
      alignments.push("center");
    } else if (cell.endsWith(":")) {
      alignments.push("right");
    } else {
      alignments.push("left");
    }
  }
  return alignments;
}

const CALLOUT_LABELS: Record<string, string> = {
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  caution: "Caution",
};

function renderMarkdownBlocks(text: string, keyPrefix: string): ReactNode[] {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip empty lines
    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Qwen3 / XML callout tags: <note>...</note>, <tip>...</tip>, <warning>...</warning>, <important>...</important>
    const calloutStart = trimmed.match(/^<(note|tip|warning|important|caution)\b[^>]*>([\s\S]*)$/i);
    if (calloutStart) {
      const tag = calloutStart[1].toLowerCase();
      const closeTagRegex = new RegExp(`</${tag}>`, "i");
      const firstRest = calloutStart[2];
      const collected: string[] = [];

      if (closeTagRegex.test(firstRest)) {
        collected.push(firstRest.replace(closeTagRegex, "").trim());
        i++;
      } else {
        if (firstRest.trim()) collected.push(firstRest.trim());
        i++;
        while (i < lines.length) {
          const curr = lines[i];
          if (closeTagRegex.test(curr)) {
            const beforeClose = curr.replace(closeTagRegex, "").trim();
            if (beforeClose) collected.push(beforeClose);
            i++;
            break;
          }
          collected.push(curr);
          i++;
        }
      }

      blocks.push(
        <div
          key={`${keyPrefix}-callout-${blockKey++}`}
          className={`md-callout md-callout-${tag}`}
        >
          <div className="md-callout-title">
            {CALLOUT_LABELS[tag] ?? "Note"}
          </div>
          <div className="md-callout-body">
            {renderMarkdownBlocks(collected.join("\n"), `${keyPrefix}-cb-${blockKey}`)}
          </div>
        </div>
      );
      continue;
    }

    // 2. Headings (# to ######)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = renderInline(headingMatch[2]);
      const cls = `md-heading md-h${level}`;
      const k = `${keyPrefix}-h-${blockKey++}`;
      if (level === 1) blocks.push(<h1 key={k} className={cls}>{content}</h1>);
      else if (level === 2) blocks.push(<h2 key={k} className={cls}>{content}</h2>);
      else if (level === 3) blocks.push(<h3 key={k} className={cls}>{content}</h3>);
      else if (level === 4) blocks.push(<h4 key={k} className={cls}>{content}</h4>);
      else if (level === 5) blocks.push(<h5 key={k} className={cls}>{content}</h5>);
      else blocks.push(<h6 key={k} className={cls}>{content}</h6>);
      i++;
      continue;
    }

    // 3. Horizontal rule (---, ***, ___)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`${keyPrefix}-hr-${blockKey++}`} className="md-hr" />);
      i++;
      continue;
    }

    // 4. GFM Table (header row + separator row)
    if (
      i + 1 < lines.length &&
      trimmed.includes("|") &&
      isTableSeparator(lines[i + 1]) !== null
    ) {
      const headers = parseTableRow(line);
      const alignments = isTableSeparator(lines[i + 1])!;
      i += 2;

      const rows: string[][] = [];
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine || !rowLine.includes("|")) break;
        rows.push(parseTableRow(lines[i]));
        i++;
      }

      blocks.push(
        <div key={`${keyPrefix}-tbl-${blockKey++}`} className="md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                {headers.map((h, idx) => (
                  <th
                    key={idx}
                    style={{ textAlign: alignments[idx] ?? "left" }}
                  >
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      style={{ textAlign: alignments[cIdx] ?? "left" }}
                    >
                      {renderInline(row[cIdx] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // 5. Blockquotes (> ... and GitHub alerts > [!NOTE])
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }

      const alertMatch = quoteLines[0]?.match(
        /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/i
      );
      if (alertMatch) {
        const tag = alertMatch[1].toLowerCase();
        blocks.push(
          <div
            key={`${keyPrefix}-alert-${blockKey++}`}
            className={`md-callout md-callout-${tag}`}
          >
            <div className="md-callout-title">
              {CALLOUT_LABELS[tag] ?? "Note"}
            </div>
            <div className="md-callout-body">
              {renderMarkdownBlocks(
                quoteLines.slice(1).join("\n"),
                `${keyPrefix}-ab-${blockKey}`
              )}
            </div>
          </div>
        );
      } else {
        blocks.push(
          <blockquote
            key={`${keyPrefix}-bq-${blockKey++}`}
            className="md-blockquote"
          >
            {renderMarkdownBlocks(
              quoteLines.join("\n"),
              `${keyPrefix}-bqb-${blockKey}`
            )}
          </blockquote>
        );
      }
      continue;
    }

    // 6. Unordered list (- , * , + )
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const currTrimmed = lines[i].trim();
        const itemMatch = currTrimmed.match(/^[-*+]\s+(.+)$/);
        if (!itemMatch) break;
        items.push(itemMatch[1]);
        i++;
      }

      blocks.push(
        <ul key={`${keyPrefix}-ul-${blockKey++}`} className="md-list md-ul">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // 7. Ordered list (1. , 2. )
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const currTrimmed = lines[i].trim();
        const itemMatch = currTrimmed.match(/^\d+\.\s+(.+)$/);
        if (!itemMatch) break;
        items.push(itemMatch[1]);
        i++;
      }

      blocks.push(
        <ol key={`${keyPrefix}-ol-${blockKey++}`} className="md-list md-ol">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // 8. Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const curr = lines[i];
      const currTrim = curr.trim();
      if (
        !currTrim ||
        /^#{1,6}\s+/.test(currTrim) ||
        /^[-*+]\s+/.test(currTrim) ||
        /^\d+\.\s+/.test(currTrim) ||
        currTrim.startsWith(">") ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(currTrim) ||
        /^<(note|tip|warning|important|caution)\b/i.test(currTrim) ||
        (i + 1 < lines.length &&
          currTrim.includes("|") &&
          isTableSeparator(lines[i + 1]) !== null)
      ) {
        break;
      }
      paraLines.push(curr);
      i++;
    }

    if (paraLines.length > 0) {
      blocks.push(
        <p key={`${keyPrefix}-p-${blockKey++}`} className="md-paragraph">
          {paraLines.map((pLine, pIdx) => (
            <span key={pIdx}>
              {renderInline(pLine)}
              {pIdx < paraLines.length - 1 && <br />}
            </span>
          ))}
        </p>
      );
    } else {
      // Safety fallback to prevent infinite loops
      blocks.push(
        <p key={`${keyPrefix}-p-${blockKey++}`} className="md-paragraph">
          {renderInline(line)}
        </p>
      );
      i++;
    }
  }

  return blocks;
}

export default function MarkdownRenderer({
  content,
  isStreaming = false,
}: {
  content: string;
  isStreaming?: boolean;
}) {
  const normalized = content.replace(/\r\n/g, "\n");
  // Split by fenced code blocks (supports unclosed trailing code fence while streaming)
  const nodes: ReactNode[] = [];
  const fenceRegex = /```([\w-]*)[ \t]*\n([\s\S]*?)(?:```|$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let segKey = 0;

  while ((match = fenceRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      const before = normalized.slice(lastIndex, match.index);
      nodes.push(...renderMarkdownBlocks(before, `seg-${segKey++}`));
    }

    const language = (match[1] ?? "").trim().toLowerCase();
    const code = match[2].replace(/\n$/, "");
    const isClosed = match[0].endsWith("```");

    if (language === "mermaid") {
      nodes.push(
        <MermaidDiagram
          key={`mermaid-${segKey++}`}
          chart={code}
          isStreaming={isStreaming}
          isClosed={isClosed}
        />
      );
    } else {
      nodes.push(
        <CodeBlock
          key={`code-${segKey++}`}
          language={match[1]}
          code={code}
        />
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < normalized.length) {
    nodes.push(
      ...renderMarkdownBlocks(normalized.slice(lastIndex), `seg-${segKey++}`)
    );
  }

  return <div className="md-root">{nodes}</div>;
}
