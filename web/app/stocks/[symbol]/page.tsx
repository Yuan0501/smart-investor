// web/app/stocks/[symbol]/page.tsx

"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  fetchStockDetails,
  fetchStockHistory,
} from "../../services/stockService";
import { removeAuthToken } from "../../services/authService";
import { priceUnit } from "../../utils/format";
import {
  StockDetails,
  StockHistoryResponse,
  TimePeriod,
} from "../../types/stock";

import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import StockChart from "../../components/StockChart";
import PeriodSelector from "../../components/PeriodSelector";
import NewsSection from "../../components/NewsSection";
import StockAiChat from "../../components/StockAiChat";
import NavBar from "../../components/NavBar";

type AlertState = { type: "success" | "error"; message: string } | null;

export default function StockDetailsPage() {
  const params = useParams();
  const router = useRouter();
  // The route param arrives URL-encoded (e.g. "%5EGSPC" for ^GSPC), so
  // decode it to get the real ticker for display, priceUnit and AI chat.
  const symbol = params.symbol
    ? decodeURIComponent(params.symbol as string).toUpperCase()
    : "";

  const [details, setDetails] = useState<StockDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<AlertState>(null);

  const [historyData, setHistoryData] = useState<StockHistoryResponse | null>(
    null
  );
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>("1d");
  const [chartLoading, setChartLoading] = useState(false);

  const [aiChatOpen, setAiChatOpen] = useState(false);

  // useCallback keeps each loader the same function until its inputs
  // change, so it can be listed as a useEffect dependency below.
  const loadStockDetails = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchStockDetails(symbol);
      setDetails(data);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load stock details";
      setAlert({ type: "error", message: msg });

      if (msg.includes("Unauthorized")) {
        removeAuthToken();
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [symbol, router]);

  const loadStockHistory = useCallback(async () => {
    try {
      setChartLoading(true);
      const data = await fetchStockHistory(symbol, selectedPeriod);
      setHistoryData(data);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load stock history";
      setAlert({ type: "error", message: msg });
      if (msg.includes("Unauthorized")) {
        removeAuthToken();
        router.push("/login");
      }
    } finally {
      setChartLoading(false);
    }
  }, [symbol, selectedPeriod, router]);

  useEffect(() => {
    if (symbol) {
      loadStockDetails();
    }
  }, [symbol, loadStockDetails]);

  useEffect(() => {
    if (symbol) {
      loadStockHistory();
    }
  }, [symbol, loadStockHistory]);

  // ── auto-dismiss alert after 3.2 s ──
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3200);
    return () => clearTimeout(timer);
  }, [alert]);

  const handlePeriodChange = (period: TimePeriod) => {
    setSelectedPeriod(period);
  };

  // ── Formatting helpers ──
  // "$" for stocks/ETFs, no prefix for indices (points, not dollars)
  const unit = priceUnit(symbol);

  const formatNumber = (num: number | null, decimals: number = 2) => {
    if (num === null) return "N/A";
    return num.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  // Price with its unit; no unit when the value is missing ("N/A", not "$N/A")
  const formatPrice = (num: number | null, prefix: string = unit) =>
    num === null ? "N/A" : `${prefix}${formatNumber(num)}`;

  const formatLargeNumber = (num: number | null) => {
    if (num === null) return "N/A";
    if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    return `$${num.toLocaleString()}`;
  };

  // Input is already a percentage: Yahoo's dividendYield is 0.31 for 0.31%
  // (it used to be a fraction like 0.0031), so no "* 100" here.
  const formatPercent = (num: number | null) => {
    if (num === null) return "N/A";
    return `${num.toFixed(2)}%`;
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
        <NavBar />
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
      <NavBar />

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
            {formatPrice(details.current_price)}
          </p>

          <div className="grid grid-cols-2 gap-3">
            {/* Today card */}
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
                    {details.regular_market_change >= 0 ? "+" : "-"}
                    {unit}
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

            {/* After Hours card */}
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
                    {unit}
                    {details.post_market_price.toFixed(2)}
                  </p>
                  <p
                    className="font-semibold m-0"
                    style={{
                      fontSize: 12,
                      color:
                        details.post_market_change >= 0 ? "#16a34a" : "#dc2626",
                    }}
                  >
                    {details.post_market_change >= 0 ? "+" : "-"}
                    {unit}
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
              ticker={symbol}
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
            <DataRow label="Open" value={formatPrice(details.open)} />
            <DataRow label="High" value={formatPrice(details.high)} />
            <DataRow label="Low" value={formatPrice(details.low)} />
            <DataRow label="Volume" value={formatNumber(details.volume, 0)} />
          </DataCard>

          {/* Valuation */}
          <DataCard title="Valuation">
            <DataRow label="P/E Ratio" value={formatNumber(details.pe_ratio)} />
            {/* EPS is earnings per share, always in dollars */}
            <DataRow label="EPS" value={formatPrice(details.eps, "$")} />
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
              value={formatPrice(details.fifty_two_week_high)}
            />
            <DataRow
              label="52W Low"
              value={formatPrice(details.fifty_two_week_low)}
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

// ── Data card component ──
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

// ── Data row component ──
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
