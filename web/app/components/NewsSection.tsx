// web/app/components/NewsSection.tsx

"use client";

import { useEffect, useState } from "react";
import { fetchStockNews } from "../services/stockService";
import type { NewsArticle } from "../types/stock";
import Spinner from "./Spinner";

interface NewsSectionProps {
  symbol: string;
}

export default function NewsSection({ symbol }: NewsSectionProps) {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!symbol) return;

    async function loadNews() {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchStockNews(symbol, 8);
        setArticles(data.articles);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load news");
      } finally {
        setLoading(false);
      }
    }

    loadNews();
  }, [symbol]);

  // ── Relative time helper ──
  function timeAgo(isoString: string): string {
    if (!isoString) return "";
    const now = Date.now();
    const then = new Date(isoString).getTime();
    const diffMs = now - then;
    const diffMin = Math.floor(diffMs / 60_000);

    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay === 1) return "Yesterday";
    if (diffDay < 7) return `${diffDay}d ago`;
    return new Date(isoString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }

  // ── Strip HTML tags from summary ──
  function stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, "").trim();
  }

  // ── Loading state ──
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="md" label="Loading news…" />
      </div>
    );
  }

  // ── Error state ──
  if (error) {
    return (
      <div
        className="text-center py-10"
        style={{ color: "#6b7a8d", fontSize: 13 }}
      >
        <p style={{ margin: 0 }}>Unable to load news.</p>
        <p style={{ margin: "4px 0 0", fontSize: 12, color: "#a3adb8" }}>
          {error}
        </p>
      </div>
    );
  }

  // ── Empty state ──
  if (articles.length === 0) {
    return (
      <div
        className="text-center py-10"
        style={{ color: "#a3adb8", fontSize: 13 }}
      >
        No recent news found for {symbol}.
      </div>
    );
  }

  // ── News list ──
  return (
    <div className="space-y-0 divide-y divide-[#e8eaed]">
      {articles.map((article, idx) => (
        <a
          key={`${article.link}-${idx}`}
          href={article.link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex gap-4 py-4 px-1 transition-colors duration-150 no-underline"
          style={{ textDecoration: "none" }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.background = "#f7f8fa";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.background = "transparent";
          }}
        >
          {/* Thumbnail */}
          <div
            className="shrink-0 rounded-[8px] overflow-hidden relative"
            style={{
              width: 96,
              height: 96,
              background: "#f0f2f5",
            }}
          >
            {article.thumbnail ? (
              <img
                src={article.thumbnail}
                alt=""
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <div
                className="flex items-center justify-center w-full h-full"
                style={{ color: "#a3adb8", fontSize: 11, fontWeight: 600 }}
              >
                NEWS
              </div>
            )}
            {/* VIDEO badge */}
            {article.content_type === "VIDEO" && (
              <div
                style={{
                  position: "absolute",
                  bottom: 4,
                  left: 4,
                  background: "rgba(0,0,0,0.7)",
                  color: "#fff",
                  fontSize: 9,
                  fontWeight: 700,
                  padding: "1px 5px",
                  borderRadius: 3,
                  letterSpacing: "0.04em",
                }}
              >
                VIDEO
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Title */}
            <h4
              className="m-0 leading-snug"
              style={{
                fontSize: 14,
                fontWeight: 600,
                color: "#1e3a5f",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {article.title}
            </h4>

            {/* Summary */}
            {article.summary && (
              <p
                className="m-0 mt-[4px]"
                style={{
                  fontSize: 12.5,
                  color: "#6b7a8d",
                  lineHeight: 1.45,
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {stripHtml(article.summary)}
              </p>
            )}

            {/* Publisher + Time */}
            <div
              className="flex items-center gap-2 mt-[6px]"
              style={{ fontSize: 12 }}
            >
              <span
                className="font-semibold"
                style={{
                  color: "#4338ca",
                  background: "#eef2ff",
                  padding: "1px 6px",
                  borderRadius: 4,
                  fontSize: 11,
                }}
              >
                {article.publisher}
              </span>
              <span style={{ color: "#a3adb8" }}>
                {timeAgo(article.published_at)}
              </span>
            </div>
          </div>
        </a>
      ))}
    </div>
  );
}
