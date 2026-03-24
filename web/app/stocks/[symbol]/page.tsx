// web/app/stocks/[symbol]/page.tsx

"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  fetchStockDetails,
  fetchStockHistory,
} from "../../services/stockService";
import {
  StockDetails,
  StockHistoryResponse,
  TimePeriod,
} from "../../types/stock";
import Logo from "../../components/Logo";
import Button from "../../components/Button";
import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import StockChart from "../../components/StockChart";
import PeriodSelector from "../../components/PeriodSelector";
import NewsSection from "../../components/NewsSection";
import StockAiChat from "../../components/StockAiChat";

type AlertState = { type: "success" | "error"; message: string } | null;

export default function StockDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const symbol = (params.symbol as string)?.toUpperCase();

  const [details, setDetails] = useState<StockDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<AlertState>(null);

  const [historyData, setHistoryData] = useState<StockHistoryResponse | null>(
    null
  );
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>("1d");
  const [chartLoading, setChartLoading] = useState(false);

  const [aiChatOpen, setAiChatOpen] = useState(false);

  useEffect(() => {
    if (symbol) {
      loadStockDetails();
    }
  }, [symbol]);

  useEffect(() => {
    if (symbol) {
      loadStockHistory();
    }
  }, [symbol, selectedPeriod]);

  // ── auto-dismiss alert after 3.2 s ──
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3200);
    return () => clearTimeout(timer);
  }, [alert]);

  async function loadStockDetails() {
    try {
      setLoading(true);
      const data = await fetchStockDetails(symbol);
      setDetails(data);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load stock details";
      setAlert({ type: "error", message: msg });

      if (msg.includes("Unauthorized")) {
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadStockHistory() {
    try {
      setChartLoading(true);
      const data = await fetchStockHistory(symbol, selectedPeriod);
      setHistoryData(data);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load stock history";
      setAlert({ type: "error", message: msg });
      setAlert({ type: "error", message: msg });
      if (msg.includes("Unauthorized")) {
        router.push("/login");
      }
    } finally {
      setChartLoading(false);
    }
  }

  const handlePeriodChange = (period: string) => {
    setSelectedPeriod(period as TimePeriod);
  };

  // ── 格式化辅助函数 ──
  const formatNumber = (num: number | null, decimals: number = 2) => {
    if (num === null) return "N/A";
    return num.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  const formatLargeNumber = (num: number | null) => {
    if (num === null) return "N/A";
    if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    return `$${num.toLocaleString()}`;
  };

  const formatPercent = (num: number | null) => {
    if (num === null) return "N/A";
    return `${(num * 100).toFixed(2)}%`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafaf8] flex items-center justify-center">
        <Spinner size="lg" label="Loading stock details…" />
      </div>
    );
  }

  if (!details) {
    return (
      <div
        className="min-h-screen bg-[#fafaf8]"
        style={{
          fontFamily: "'Geist','SF Pro Display',system-ui,sans-serif",
        }}
      >
        <nav
          className="bg-white border-b border-[#e8eaed] flex items-center justify-between px-7"
          style={{ height: 58 }}
        >
          <Logo />
          <Button
            variant="secondary"
            onClick={() => router.push("/subscriptions")}
          >
            ← Back
          </Button>
        </nav>
        <div
          className="flex items-center justify-center"
          style={{ height: "calc(100vh - 58px)" }}
        >
          <div className="text-center">
            {alert && (
              <Alert
                type={alert.type}
                message={alert.message}
                onDismiss={() => setAlert(null)}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#fafaf8]"
      style={{ fontFamily: "'Geist','SF Pro Display',system-ui,sans-serif" }}
    >
      {/* ── nav bar ── */}
      <nav
        className="bg-white border-b border-[#e8eaed] flex items-center justify-between px-7"
        style={{ height: 58 }}
      >
        <Logo />

        <div className="flex items-center gap-3">
          <button
            onClick={() => setAiChatOpen(true)}
            className="flex items-center gap-[6px] text-white border-none rounded-lg font-semibold cursor-pointer transition-all duration-200 hover:opacity-90"
            style={{
              background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
              padding: "8px 16px",
              fontSize: 12.5,
              boxShadow: "0 2px 10px rgba(124,58,237,0.25)",
            }}
          >
            AI Analysis
          </button>

          <Button
            variant="secondary"
            onClick={() => router.push("/subscriptions")}
          >
            ← Back to Subscriptions
          </Button>
        </div>
      </nav>

      {/* ── main content ── */}
      <main className="max-w-[1040px] mx-auto px-5 py-8 box-border">
        {/* alert */}
        {alert && (
          <Alert
            type={alert.type}
            message={alert.message}
            onDismiss={() => setAlert(null)}
          />
        )}

        {/* ── header ── */}
        <div className="mb-6">
          <h1
            className="text-[#1e3a5f] font-bold m-0"
            style={{ fontSize: 32, fontFamily: "monospace" }}
          >
            {details.symbol}
          </h1>
          <p className="text-[#6b7a8d] m-0 mt-1" style={{ fontSize: 16 }}>
            {details.name}
          </p>
        </div>

        {/* ── current price card ── */}
        <div className="bg-white rounded-[12px] border border-[#e8eaed] shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-6 mb-5">
          <h2
            className="text-[#a3adb8] uppercase tracking-[0.08em] font-bold m-0 mb-2"
            style={{ fontSize: 10 }}
          >
            Current Price
          </h2>
          <p className="text-[#1e3a5f] font-bold m-0" style={{ fontSize: 40 }}>
            ${formatNumber(details.current_price)}
          </p>

          <div className="grid grid-cols-2 gap-3">
            {/* Today 卡片 */}
            {details.regular_market_change !== null &&
              details.regular_market_change_percent !== null && (
                <div className="bg-[#f7f8fa] rounded-[8px] p-3">
                  <p
                    className="text-[#6b7a8d] m-0 mb-2"
                    style={{ fontSize: 11 }}
                  >
                    Today
                  </p>
                  <p
                    className="font-bold m-0 mb-1"
                    style={{
                      fontSize: 18,
                      color:
                        details.regular_market_change >= 0
                          ? "#16a34a"
                          : "#dc2626",
                    }}
                  >
                    {details.regular_market_change >= 0 ? "+" : ""}$
                    {Math.abs(details.regular_market_change).toFixed(2)}
                  </p>
                  <p
                    className="font-semibold m-0"
                    style={{
                      fontSize: 12,
                      color:
                        details.regular_market_change >= 0
                          ? "#16a34a"
                          : "#dc2626",
                    }}
                  >
                    {details.regular_market_change_percent >= 0 ? "+" : ""}
                    {details.regular_market_change_percent.toFixed(2)}%
                  </p>
                </div>
              )}

            {/* After Hours 卡片 */}
            {details.post_market_price !== null &&
              details.post_market_change !== null &&
              details.post_market_change_percent !== null && (
                <div className="bg-[#f7f8fa] rounded-[8px] p-3">
                  <p
                    className="text-[#6b7a8d] m-0 mb-2"
                    style={{ fontSize: 11 }}
                  >
                    After Hours
                  </p>
                  <p
                    className="text-[#1e3a5f] font-bold m-0 mb-1"
                    style={{ fontSize: 18 }}
                  >
                    ${details.post_market_price.toFixed(2)}
                  </p>
                  <p
                    className="font-semibold m-0"
                    style={{
                      fontSize: 12,
                      color:
                        details.post_market_change >= 0 ? "#16a34a" : "#dc2626",
                    }}
                  >
                    {details.post_market_change >= 0 ? "+" : ""}$
                    {Math.abs(details.post_market_change).toFixed(2)} (
                    {details.post_market_change_percent >= 0 ? "+" : ""}
                    {details.post_market_change_percent.toFixed(2)}%)
                  </p>
                </div>
              )}
          </div>
        </div>

        {/* ── chart and period selector ── */}
        <div className="bg-white rounded-[12px] border border-[#e8eaed] shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-6 mb-5">
          <div className="flex justify-between items-center mb-5">
            <h2
              className="text-[#1e3a5f] font-bold m-0"
              style={{ fontSize: 18 }}
            >
              Price Chart
            </h2>
            <PeriodSelector
              selectedPeriod={selectedPeriod}
              onPeriodChange={handlePeriodChange}
            />
          </div>

          {chartLoading ? (
            <div className="h-[400px] flex items-center justify-center">
              <Spinner size="md" label="Loading chart..." />
            </div>
          ) : historyData ? (
            <StockChart
              data={historyData.data}
              period={selectedPeriod}
              basePrice={historyData.base_price}
            />
          ) : (
            <div className="h-[400px] flex items-center justify-center text-[#6b7a8d]">
              No chart data available
            </div>
          )}
        </div>

        {/* ── data grid ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Today's Trading */}
          <DataCard title="Today's Trading">
            <DataRow label="Open" value={`$${formatNumber(details.open)}`} />
            <DataRow label="High" value={`$${formatNumber(details.high)}`} />
            <DataRow label="Low" value={`$${formatNumber(details.low)}`} />
            <DataRow label="Volume" value={formatNumber(details.volume, 0)} />
          </DataCard>

          {/* Valuation */}
          <DataCard title="Valuation">
            <DataRow label="P/E Ratio" value={formatNumber(details.pe_ratio)} />
            <DataRow label="EPS" value={`$${formatNumber(details.eps)}`} />
            <DataRow
              label="Market Cap"
              value={formatLargeNumber(details.market_cap)}
            />
            <DataRow label="Beta" value={formatNumber(details.beta)} />
          </DataCard>

          {/* 52 Week Range */}
          <DataCard title="52 Week Range">
            <DataRow
              label="52W High"
              value={`$${formatNumber(details.fifty_two_week_high)}`}
            />
            <DataRow
              label="52W Low"
              value={`$${formatNumber(details.fifty_two_week_low)}`}
            />
            <DataRow
              label="Avg Volume"
              value={formatNumber(details.average_volume, 0)}
            />
            <DataRow
              label="Dividend Yield"
              value={formatPercent(details.dividend_yield)}
            />
          </DataCard>
        </div>

        {/* ── Recent News ── */}
        <div className="bg-white rounded-[12px] border border-[#e8eaed] shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-6 mt-5">
          <h3
            className="text-[#a3adb8] uppercase tracking-[0.08em] font-bold m-0 mb-2"
            style={{ fontSize: 10 }}
          >
            Recent News
          </h3>
          <NewsSection symbol={symbol} />
        </div>
      </main>

      <StockAiChat
        ticker={symbol}
        stockName={details.name}
        isOpen={aiChatOpen}
        onClose={() => setAiChatOpen(false)}
      />
    </div>
  );
}

// ── 数据卡片组件 ──
function DataCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-[12px] border border-[#e8eaed] shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-6">
      <h3
        className="text-[#a3adb8] uppercase tracking-[0.08em] font-bold m-0 mb-4"
        style={{ fontSize: 10 }}
      >
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

// ── 数据行组件 ──
function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-[#6b7a8d]" style={{ fontSize: 13 }}>
        {label}
      </span>
      <span className="text-[#1e3a5f] font-semibold" style={{ fontSize: 13 }}>
        {value}
      </span>
    </div>
  );
}
