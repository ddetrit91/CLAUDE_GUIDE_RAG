"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children ?? "").replace(/\n$/, "");
  const isBlock = Boolean(className) || codeText.includes("\n");

  if (!isBlock) {
    return (
      <code className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[0.84em] text-[var(--accent)] border border-[var(--border-subtle)]">
        {children}
      </code>
    );
  }

  const language = className?.replace("language-", "") || "text";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unsupported
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-1.5 text-[11px] text-[var(--text-muted)]">
        <span className="font-mono">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              Скопировано
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Копировать
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-[13px] leading-relaxed text-[var(--text-primary)]">
        <code>{codeText}</code>
      </pre>
    </div>
  );
}

/**
 * Turns inline [S1] / [S2] markers into interactive anchor links handled by the citation click handler.
 */
function linkifySourceCitations(markdown: string): string {
  return markdown.replace(/\[(S\d+)\]/g, "[$1](#cite-$1)");
}

export function MarkdownRenderer({
  content,
  onCitationClick,
}: {
  content: string;
  onCitationClick?: (citationId: string) => void;
}) {
  const processed = linkifySourceCitations(content);

  return (
    <div className="prose-claude space-y-3 text-[14.5px] leading-[1.65] text-[var(--text-primary)]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-4 mb-2 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-4 mb-2 text-base font-semibold tracking-tight text-[var(--text-primary)]">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-3 mb-1.5 text-sm font-semibold text-[var(--text-primary)]">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="text-[var(--text-primary)]">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc space-y-1.5 pl-5 text-[var(--text-primary)]">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-1.5 pl-5 text-[var(--text-primary)]">
              {children}
            </ol>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 py-2 text-sm text-[var(--text-primary)] rounded-r-lg">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
              <table className="w-full border-collapse text-left text-xs">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 font-semibold text-[var(--text-primary)]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-[var(--border-subtle)] px-3 py-2 text-[var(--text-secondary)]">
              {children}
            </td>
          ),
          code: ({ className, children }) => (
            <CodeBlock className={className}>{children}</CodeBlock>
          ),
          a: ({ href, children }) => {
            if (href?.startsWith("#cite-")) {
              const citeId = href.replace("#cite-", "");
              return (
                <button
                  type="button"
                  onClick={() => onCitationClick?.(citeId)}
                  className="mx-0.5 inline-flex items-center rounded border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white"
                  title={`Открыть источник ${citeId}`}
                >
                  {children}
                </button>
              );
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-2 hover:decoration-[var(--accent)]"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
}
