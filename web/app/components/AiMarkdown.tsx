"use client";

/**
 * components/AiMarkdown.tsx
 *
 * Lightweight markdown renderer for the AI analysis text.
 * Supports: ## headers, **bold**, numbered lists (1. 2. 3.)
 * No external dependencies needed.
 */

interface AiMarkdownProps {
  text: string;
}

export default function AiMarkdown({ text }: AiMarkdownProps) {
  const lines = text.split("\n");

  return (
    <div
      style={{
        lineHeight: 1.7,
        fontSize: 13.5,
        color: "#374151",
      }}
    >
      {lines.map((line, i) => {
        const trimmed = line.trim();

        // Empty line → spacer
        if (!trimmed) return <div key={i} style={{ height: 6 }} />;

        // ## Header
        if (trimmed.startsWith("## ")) {
          return (
            <h3
              key={i}
              className="text-[14px] font-bold text-[#1e3a5f] m-0"
              style={{
                margin: "16px 0 8px",
                borderBottom: "1px solid #e8eaed",
                paddingBottom: 6,
              }}
            >
              {trimmed.replace("## ", "")}
            </h3>
          );
        }

        // Numbered list (1. 2. 3.)
        if (/^\d+\./.test(trimmed)) {
          const num = trimmed.match(/^\d+/)![0];
          const content = trimmed.replace(/^\d+\.\s*/, "");
          return (
            <div
              key={i}
              className="flex gap-[6px]"
              style={{ paddingLeft: 6, marginBottom: 5 }}
            >
              <span
                className="font-bold text-[#7c3aed]"
                style={{ minWidth: 14, fontSize: 13 }}
              >
                {num}.
              </span>
              <span style={{ fontSize: 13 }}>{renderBold(content)}</span>
            </div>
          );
        }

        // Regular paragraph
        return (
          <p key={i} style={{ margin: "5px 0", fontSize: 13.5 }}>
            {renderBold(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

// Render **bold** text segments
function renderBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="text-[#1e3a5f] font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}
