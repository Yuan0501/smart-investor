// web/app/dashboard/page.tsx

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import Logo from "../components/Logo";
import Spinner from "../components/Spinner";
import AiMarkdown from "../components/AiMarkdown";
import NavBar from "../components/NavBar";

import {
  fetchDashboardOverview,
  fetchDashboardNews,
  fetchDashboardAiBrief,
} from "../services/dashboardService";
import { removeAuthToken } from "../services/authService";
import { priceUnit } from "../utils/format";

import type {
  DashboardOverviewResponse,
  DashboardNewsResponse,
  DashboardAiBriefResponse,
  StockMover,
  DashboardNewsArticle,
} from "../types/dashboard";

// ═══════════════════════════════════════════════════════════════
// Dashboard Page
// ═══════════════════════════════════════════════════════════════

export default function DashboardPage() {
  const router = useRouter();

  // ── Three independent loading states (parallel fetch) ──
  const [overview, setOverview] = useState<DashboardOverviewResponse | null>(
    null
  );
  const [overviewLoading, setOverviewLoading] = useState(true);

  const [news, setNews] = useState<DashboardNewsResponse | null>(null);
  const [newsLoading, setNewsLoading] = useState(true);

  const [aiBrief, setAiBrief] = useState<DashboardAiBriefResponse | null>(null);
  const [aiBriefLoading, setAiBriefLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  // ── Parallel fetch on mount ──
  useEffect(() => {
    // 1. Overview (fast)
    fetchDashboardOverview()
      .then(setOverview)
      .catch((err) => {
        if (err.message.includes("Unauthorized")) {
          removeAuthToken();
          router.push("/login");
          return;
        }
        setError(err.message);
      })
      .finally(() => setOverviewLoading(false));

    // 2. News (medium)
    fetchDashboardNews(8)
      .then(setNews)
      .catch(() => {}) // non-critical, fail silently
      .finally(() => setNewsLoading(false));

    // 3. AI Brief (slow)
    fetchDashboardAiBrief()
      .then(setAiBrief)
      .catch(() => {}) // non-critical, fail silently
      .finally(() => setAiBriefLoading(false));
  }, []);

  // ── Greeting based on time ──
  function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }

  function formatDate(): string {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
  }

  // ── Full-page loading (only for first load) ──
  if (overviewLoading && !overview) {
    return (
      <div className="min-h-screen bg-[#fafaf8] flex items-center justify-center">
        <Spinner size="lg" label="Loading dashboard…" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#fafaf8]"
      style={{ fontFamily: "'Geist','SF Pro Display',system-ui,sans-serif" }}
    >
      {/* ── Navbar ── */}
      <NavBar />

      {/* ── Main content ── */}
      <main className="max-w-[960px] mx-auto px-5 py-6 box-border">
        {/* ── Greeting ── */}
        <h1
          className="text-[#1e3a5f] font-bold m-0"
          style={{ fontSize: 22, letterSpacing: "-0.02em" }}
        >
          {getGreeting()}, {overview?.user_name || "there"}
        </h1>
        <p className="text-[#a3adb8] m-0 mt-1" style={{ fontSize: 13 }}>
          {formatDate()}
          {overview && overview.stock_count > 0 && (
            <span> — Tracking {overview.stock_count} stocks</span>
          )}
        </p>

        {/* ── Error banner ── */}
        {error && (
          <div
            className="mt-4 px-4 py-3 rounded-[10px] border bg-[#fef2f2] border-[#fecaca] text-[#b91c1c]"
            style={{ fontSize: 13 }}
          >
            {error}
          </div>
        )}

        {/* ── Market Indices ── */}
        <div
          className="grid gap-3 mt-5"
          style={{ gridTemplateColumns: "repeat(3, 1fr)" }}
        >
          {overview?.indices.map((idx) => (
            <IndexCard key={idx.symbol} index={idx} />
          ))}
        </div>

        {/* ── AI Brief ── */}
        <div className="mt-5">
          <AiBriefCard loading={aiBriefLoading} data={aiBrief} />
        </div>

        {/* ── Top Movers ── */}
        {overview && overview.movers.length > 0 && (
          <div className="mt-5">
            <div className="flex items-center justify-between mb-3">
              <h2
                className="text-[#1e3a5f] font-bold m-0"
                style={{ fontSize: 15 }}
              >
                Your stocks — today&apos;s movers
              </h2>
              <button
                onClick={() => router.push("/subscriptions")}
                className="text-[#7c3aed] font-semibold bg-transparent border-none cursor-pointer"
                style={{ fontSize: 12 }}
              >
                View all →
              </button>
            </div>
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: "repeat(2, 1fr)" }}
            >
              {overview.movers.map((mover) => (
                <MoverCard
                  key={mover.ticker}
                  mover={mover}
                  onClick={() => router.push(`/stocks/${mover.ticker}`)}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── News ── */}
        <div className="mt-5 mb-8">
          <h2
            className="text-[#1e3a5f] font-bold m-0 mb-3"
            style={{ fontSize: 15 }}
          >
            Latest news from your stocks
          </h2>
          {newsLoading ? (
            <div className="py-8 flex justify-center">
              <Spinner size="sm" label="Loading news…" />
            </div>
          ) : news && news.articles.length > 0 ? (
            <div className="flex flex-col gap-2">
              {news.articles.map((article, i) => (
                <NewsCard key={`${article.ticker}-${i}`} article={article} />
              ))}
            </div>
          ) : (
            <div
              className="text-center py-10 text-[#a3adb8]"
              style={{ fontSize: 13 }}
            >
              No recent news from your subscriptions
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Sub-components
// ═══════════════════════════════════════════════════════════════

// ── Index Card (S&P 500, NASDAQ, DOW) ─────────────────────────

function IndexCard({
  index,
}: {
  index: DashboardOverviewResponse["indices"][0];
}) {
  const isUp = index.change >= 0;
  const sign = isUp ? "+" : "";

  return (
    <div
      className="bg-white rounded-[12px] border border-[#e8eaed] p-4"
      style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}
    >
      <p
        className="text-[#6b7a8d] font-semibold m-0"
        style={{ fontSize: 11.5 }}
      >
        {index.name}
      </p>
      <p
        className="text-[#1e3a5f] font-bold m-0 mt-1"
        style={{ fontSize: 20, fontFamily: "'SF Mono',monospace" }}
      >
        {index.price.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </p>
      <p
        className="font-semibold m-0 mt-1"
        style={{
          fontSize: 12,
          fontFamily: "'SF Mono',monospace",
          color: isUp ? "#16a34a" : "#dc2626",
        }}
      >
        {sign}
        {index.change_percent.toFixed(2)}% &nbsp;
        {sign}
        {index.change.toFixed(2)}
      </p>
    </div>
  );
}

// ── AI Brief Card ─────────────────────────────────────────────

function AiBriefCard({
  loading,
  data,
}: {
  loading: boolean;
  data: DashboardAiBriefResponse | null;
}) {
  const router = useRouter();

  return (
    <div
      className="bg-white rounded-[12px] border border-[#ddd6fe] p-5"
      style={{ boxShadow: "0 2px 10px rgba(124,58,237,0.06)" }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div
          className="flex items-center justify-center"
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: "#f5f3ff",
            border: "1px solid #ddd6fe",
            fontSize: 14,
          }}
        >
          ✨
        </div>
        <span className="text-[#7c3aed] font-bold" style={{ fontSize: 13 }}>
          AI market brief
        </span>
      </div>

      {/* Body */}
      {loading ? (
        <div className="py-4 flex items-center gap-3">
          <Spinner size="sm" />
          <span className="text-[#a3adb8]" style={{ fontSize: 12.5 }}>
            AI is analyzing your stocks…
          </span>
        </div>
      ) : data ? (
        <>
          <div style={{ fontSize: 13, color: "#6b7a8d", lineHeight: 1.65 }}>
            <AiMarkdown text={data.brief} />
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => router.push("/subscriptions")}
              className="text-white border-none rounded-lg font-semibold cursor-pointer transition-all duration-200"
              style={{
                background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
                padding: "7px 16px",
                fontSize: 12,
                boxShadow: "0 2px 8px rgba(124,58,237,0.2)",
              }}
            >
              Ask follow-up
            </button>
          </div>
        </>
      ) : (
        <p className="text-[#a3adb8] m-0" style={{ fontSize: 12.5 }}>
          Subscribe to stocks to get AI market insights.
        </p>
      )}
    </div>
  );
}

// ── Mover Card (user's stock) ─────────────────────────────────

function MoverCard({
  mover,
  onClick,
}: {
  mover: StockMover;
  onClick: () => void;
}) {
  const isUp = (mover.change ?? 0) >= 0;
  const sign = isUp ? "+" : "";
  const stripeColor =
    mover.change_percent != null ? (isUp ? "#16a34a" : "#dc2626") : "#e8eaed";

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-[12px] border border-[#e8eaed] flex items-center justify-between cursor-pointer transition-all duration-150 hover:border-[#c4c8cc]"
      style={{
        padding: "13px 16px",
        paddingLeft: 13,
        borderLeft: `3px solid ${stripeColor}`,
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}
    >
      <div>
        <p
          className="text-[#1e3a5f] font-bold m-0"
          style={{ fontSize: 13.5, fontFamily: "'SF Mono',monospace" }}
        >
          {mover.ticker}
        </p>
        <p
          className="text-[#a3adb8] m-0 mt-[2px]"
          style={{
            fontSize: 11,
            maxWidth: 140,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {mover.name}
        </p>
      </div>
      <div style={{ textAlign: "right" }}>
        <p
          className="text-[#1e3a5f] font-semibold m-0"
          style={{ fontSize: 13, fontFamily: "'SF Mono',monospace" }}
        >
          {mover.price != null
            ? `${priceUnit(mover.ticker)}${mover.price.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`
            : "N/A"}
        </p>
        {mover.change_percent != null && (
          <p
            className="font-semibold m-0 mt-[2px]"
            style={{
              fontSize: 11.5,
              fontFamily: "'SF Mono',monospace",
              color: isUp ? "#16a34a" : "#dc2626",
            }}
          >
            {sign}
            {mover.change_percent.toFixed(2)}%
          </p>
        )}
      </div>
    </div>
  );
}

// ── News Card ─────────────────────────────────────────────────

function NewsCard({ article }: { article: DashboardNewsArticle }) {
  // Relative time helper
  function timeAgo(iso: string): string {
    if (!iso) return "";
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60_000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days}d ago`;
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }

  return (
    <a
      href={article.link}
      target="_blank"
      rel="noopener noreferrer"
      className="bg-white rounded-[10px] border border-[#e8eaed] flex gap-3 no-underline transition-all duration-150 hover:border-[#c4c8cc]"
      style={{
        padding: "11px 14px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
      }}
    >
      {/* Thumbnail */}
      {article.thumbnail ? (
        <img
          src={article.thumbnail}
          alt=""
          className="rounded-[6px] object-cover shrink-0"
          style={{ width: 60, height: 44 }}
        />
      ) : (
        <div
          className="rounded-[6px] bg-[#f0f2f5] shrink-0 flex items-center justify-center"
          style={{ width: 60, height: 44 }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#a3adb8"
            strokeWidth="1.5"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="9" y1="21" x2="9" y2="9" />
          </svg>
        </div>
      )}

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p
          className="text-[#1e3a5f] font-semibold m-0"
          style={{
            fontSize: 12,
            lineHeight: 1.4,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {article.title}
        </p>
        <p className="text-[#a3adb8] m-0 mt-1" style={{ fontSize: 10.5 }}>
          {article.publisher} · {timeAgo(article.published_at)}
          <span
            className="font-semibold ml-2"
            style={{
              fontSize: 10,
              color: "#4338ca",
              background: "#eef2ff",
              padding: "1px 5px",
              borderRadius: 3,
            }}
          >
            {article.ticker}
          </span>
        </p>
      </div>
    </a>
  );
}
