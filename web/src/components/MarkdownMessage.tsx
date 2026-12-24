'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Renders a complete answer as safe Markdown. Raw HTML is disabled.
 * Tables scroll inside a wrapper so long rows do not break the chat layout.
 */
export default function MarkdownMessage({ children }: { children: string }) {
  return (
    <div className="answer-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          a: ({ href, children: label }) => (
            <a href={href} target="_blank" rel="noreferrer noopener">{label}</a>
          ),
          table: ({ children: rows }) => (
            <div className="answer-md-table-wrap">
              <table>{rows}</table>
            </div>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
