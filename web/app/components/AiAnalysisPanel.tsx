"use client";

import { useState } from "react";
import { analyzeTodayTrend } from "../services/aiAnalysisService";
import { TodayTrendResponse } from "../types/aiAnalysis";
import AiMarkdown from "./AiMarkdown";

/**
 * components/AiAnalysisPanel.tsx
 *
 * Self-contained AI analysis panel for the subscription page.
 * Handles its own loading/error/result state.
 *
 * Props:
 *   stockCount — number of subscribed stocks (used for display text + disable button)
 */

interface AiAnalysisPanelProps {
  stockCount: number;
}

export default function AiAnalysisPanel({ stockCount }: AiAnalysisPanelProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TodayTrendResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await analyzeTodayTrend();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-[14px] h-full">
      {/* Section header + analyze button */}
      <div className="flex items-center justify-between shrink-0">
        <h2 className="text-[18px] font-bold text-[#1e3a5f] m-0">
          🤖 AI Trend Analysis
        </h2>
        <button
          onClick={handleAnalyze}
          disabled={loading || stockCount === 0}
          className="text-white border-none rounded-lg font-semibold whitespace-nowrap transition-all duration-200"
          style={{
            background:
              loading || stockCount === 0
                ? "#a3adb8"
                : "linear-gradient(135deg, #7c3aed, #a78bfa)",
            padding: "7px 16px",
            fontSize: 12,
            cursor: loading || stockCount === 0 ? "not-allowed" : "pointer",
            boxShadow:
              loading || stockCount === 0
                ? "none"
                : "0 3px 10px rgba(124, 58, 237, 0.25)",
          }}
        >
          {loading ? "⏳ Analyzing..." : "🚀 Analyze"}
        </button>
      </div>

      {/* AI content card */}
      <div
        className="bg-white rounded-[12px] overflow-hidden shrink-0"
        style={{
          border: "1px solid #ddd6fe",
          boxShadow: "0 2px 12px rgba(124, 58, 237, 0.06)",
        }}
      >
        {/* Loading state */}
        {loading && <AiLoadingShimmer />}

        {/* Error state */}
        {error && (
          <div className="p-[14px_18px]">
            <div
              className="flex items-center gap-2 rounded-lg"
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                padding: "12px 14px",
              }}
            >
              <span>⚠️</span>
              <span className="text-[12px] font-medium text-[#dc2626]">
                {error}
              </span>
            </div>
          </div>
        )}

        {/* Result state */}
        {result && !loading && (
          <div>
            {/* Report header bar */}
            <div
              className="flex items-center justify-between"
              style={{
                padding: "12px 18px",
                borderBottom: "1px solid #ddd6fe",
                background: "linear-gradient(135deg, #f5f3ff 0%, white 70%)",
              }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="flex items-center justify-center"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
                  }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="white"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <path d="M12 2L12 6M12 18L12 22M2 12L6 12M18 12L22 12M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93" />
                  </svg>
                </div>
                <span className="font-bold text-[13px] text-[#1e3a5f]">
                  Analysis Report
                </span>
              </div>
              <span
                className="text-[#a3adb8] bg-[#f7f8fa] rounded-[5px]"
                style={{
                  fontSize: 10,
                  padding: "3px 8px",
                  border: "1px solid #e8eaed",
                }}
              >
                {new Date().toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}{" "}
                · {result.stocks_analyzed} stocks
              </span>
            </div>

            {/* Analysis text */}
            <div style={{ padding: "16px 18px 22px" }}>
              <AiMarkdown text={result.analysis} />
            </div>
          </div>
        )}

        {/* Empty state — no analysis run yet */}
        {!result && !loading && !error && (
          <div className="text-center" style={{ padding: "48px 20px" }}>
            <div
              className="flex items-center justify-center mx-auto"
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                marginBottom: 12,
                background: "#f5f3ff",
                border: "1px solid #ddd6fe",
              }}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#7c3aed"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <path d="M12 2L12 6M12 18L12 22M2 12L6 12M18 12L22 12M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93" />
              </svg>
            </div>
            <p className="text-[#1e3a5f] text-[13px] font-semibold m-0 mb-1">
              Click &quot;Analyze&quot; to get today&apos;s report
            </p>
            <p
              className="text-[#a3adb8] text-[12px] m-0 mx-auto"
              style={{ maxWidth: 280, lineHeight: 1.5 }}
            >
              AI will analyze your {stockCount} subscribed stocks across market
              overview, individual performance, key signals, and short-term
              outlook.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Shimmer loading animation ──────────────────────────────────────────
function AiLoadingShimmer() {
  const widths = [100, 85, 92, 70, 88, 60, 95, 78];

  return (
    <div style={{ padding: "24px 20px" }}>
      <div className="flex items-center gap-[10px] mb-[22px]">
        <div
          className="flex items-center justify-center shrink-0"
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
            animation: "ai-pulse 2s ease-in-out infinite",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M12 2L12 6M12 18L12 22M2 12L6 12M18 12L22 12M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93" />
          </svg>
        </div>
        <div>
          <div className="font-bold text-[14px] text-[#1e3a5f]">
            Analyzing your stocks...
          </div>
          <div className="text-[11px] text-[#a3adb8] mt-[1px]">
            Fetching real-time data and generating insights
          </div>
        </div>
      </div>

      {widths.map((w, i) => (
        <div
          key={i}
          className="rounded-[5px]"
          style={{
            height: 10,
            marginBottom: 10,
            width: `${w}%`,
            background:
              "linear-gradient(90deg, #f5f3ff 25%, #ede9fe 50%, #f5f3ff 75%)",
            backgroundSize: "200% 100%",
            animation: `ai-shimmer 1.5s ease-in-out infinite`,
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}

      <style>{`
        @keyframes ai-shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        @keyframes ai-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  );
}
