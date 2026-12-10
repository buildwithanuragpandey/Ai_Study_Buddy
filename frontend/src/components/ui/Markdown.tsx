import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export const Markdown: React.FC<{ content: string; className?: string }> = ({ content, className = "" }) => {
  return (
    <div className={`space-y-2.5 text-sm leading-relaxed ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h1 className="text-lg font-bold mt-3 mb-1">{children}</h1>,
          h2: ({ children }) => <h2 className="text-base font-bold mt-3 mb-1">{children}</h2>,
          h3: ({ children }) => <h3 className="text-sm font-bold mt-2.5 mb-1">{children}</h3>,
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1">{children}</ol>,
          li: ({ children }) => <li>{children}</li>,
          hr: () => <hr className="border-slate-200 dark:border-slate-700 my-3" />,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-brand-500 pl-3 italic text-slate-600 dark:text-slate-300">
              {children}
            </blockquote>
          ),
          code: ({ className: codeClass, children }) => {
            const isBlock = Boolean(codeClass);
            return isBlock ? (
              <pre className="rounded-xl bg-slate-900 text-slate-100 p-3 text-xs overflow-x-auto my-2">
                <code>{children}</code>
              </pre>
            ) : (
              <code className="rounded bg-slate-200/70 dark:bg-slate-700/70 px-1.5 py-0.5 text-xs font-mono">
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-2 rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-xs text-left border-collapse">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
              {children}
            </thead>
          ),
          th: ({ children }) => <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">{children}</th>,
          td: ({ children }) => <td className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">{children}</td>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

