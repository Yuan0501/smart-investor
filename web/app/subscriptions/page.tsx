"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import Alert from "../components/Alert";
import Button from "../components/Button";
import Input from "../components/Input";
import StockRow from "../components/StockRow";
import Spinner from "../components/Spinner";
import ConfirmDialog from "../components/ConfirmDialog";
import AiChatPanel from "../components/AiChatPanel";
import NavBar from "../components/NavBar";

import {
  fetchSubscriptions,
  addSubscription,
  removeSubscription,
  searchStocks,
} from "../services/subscriptionService";
import { Subscription, StockSearchResult } from "../types/subscription";
import { removeAuthToken } from "../services/authService";

type AlertState = { type: "success" | "error"; message: string } | null;

export default function SubscriptionsPage() {
  // State management
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<AlertState>(null);

  // Search related state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<StockSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    ticker: "",
  });

  const router = useRouter();

  // Fetch user's subscriptions from backend. Also called again after
  // subscribing / unsubscribing. useCallback keeps it the same function so
  // it can be a useEffect dependency.
  const loadSubscriptions = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchSubscriptions();
      setSubscriptions(data);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load subscriptions";
      setAlert({ type: "error", message: msg });

      // 401 → clear the stale token and go back to login
      if (msg.includes("Unauthorized")) {
        removeAuthToken();
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Load subscriptions when component mounts
  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  // ── auto-dismiss alert after 3.2 s ──────────────────────────────────
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3200);
    return () => clearTimeout(timer);
  }, [alert]);

  // Handle search input with debounce
  async function handleSearch() {
    const trimmedQuery = searchQuery.trim();

    if (!trimmedQuery) {
      setAlert({ type: "error", message: "Please enter a search term" });
      setShowSearchResults(false);
      return;
    }

    try {
      setSearching(true);
      const results = await searchStocks(trimmedQuery);
      setSearchResults(results);
      setShowSearchResults(true);

      if (results.length === 0) {
        setAlert({
          type: "error",
          message: `No stocks found for "${trimmedQuery}". Try a different search term or ticker symbol.`,
        });
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Search failed",
      });
      setSearchResults([]);
      setShowSearchResults(false);
    } finally {
      setSearching(false);
    }
  }

  // Handle adding subscription from search results
  async function handleAddFromSearch(ticker: string) {
    try {
      const message = await addSubscription(ticker);
      setAlert({ type: "success", message });

      // Clear search
      setSearchQuery("");
      setSearchResults([]);
      setShowSearchResults(false);

      // Reload subscriptions to show the new one
      await loadSubscriptions();
    } catch (err) {
      setAlert({
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to add subscription",
      });
    }
  }

  function handleRemove(ticker: string) {
    setConfirmDialog({ isOpen: true, ticker });
  }

  async function confirmRemove() {
    const ticker = confirmDialog.ticker;
    setConfirmDialog({ isOpen: false, ticker: "" });
    try {
      const message = await removeSubscription(ticker);
      setAlert({ type: "success", message });
      await loadSubscriptions();
    } catch (err) {
      setAlert({
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to remove subscription",
      });
    }
  }

  function cancelRemove() {
    setConfirmDialog({ isOpen: false, ticker: "" });
  }

  // Handle key press in search input
  function handleKeyPress(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      handleSearch();
    }
  }

  // Clear search
  function handleClearSearch() {
    setSearchQuery("");
    setSearchResults([]);
    setShowSearchResults(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Spinner size="lg" label="Loading your portfolio…" />
      </div>
    );
  }

  return (
    <div
      className="h-screen overflow-hidden bg-[#fafaf8] flex flex-col"
      style={{ fontFamily: "'Geist','SF Pro Display',system-ui,sans-serif" }}
    >
      {/* ── nav bar ── */}
      <NavBar />

      {/* ── CHANGED: alert is now above the two columns, not inside <main> ── */}
      {alert && (
        <div className="shrink-0 max-w-[1200px] w-full mx-auto px-7 pt-4">
          <Alert
            type={alert.type}
            message={alert.message}
            onDismiss={() => setAlert(null)}
          />
        </div>
      )}

      <div
        className="overflow-hidden max-w-[1200px] w-full mx-auto grid gap-5"
        style={{
          gridTemplateColumns: "1fr 1fr",
          gridTemplateRows: "1fr",
          padding: "24px 28px 20px",
          height: alert ? "calc(100vh - 58px - 60px)" : "calc(100vh - 58px)",
        }}
      >
        {/* ──────────── LEFT COLUMN: Subscriptions ──────────── */}
        {/* NEW: wrapped in scrollable column container */}
        <div className="overflow-auto flex flex-col gap-[14px] scroll-panel">
          {/* NEW: section header with stock count */}
          <div className="flex items-center justify-between shrink-0">
            <h2 className="text-[18px] font-bold text-[#1e3a5f] m-0">
              📋 Subscriptions
            </h2>
            <span className="text-[11px] text-[#a3adb8]">
              {subscriptions.length} stocks tracked
            </span>
          </div>

          {/* ── search card ── */}
          <div className="bg-white rounded-[12px] border border-[#e8eaed] shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-[14px_16px] shrink-0">
            {/* input row */}
            <div className="flex gap-[10px] items-end">
              <div className="flex-1 min-w-0">
                <Input
                  id="ticker-search"
                  type="text"
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onKeyPress={handleKeyPress}
                  placeholder="Search by company name or ticker (e.g., Apple, AAPL)"
                  mono
                  disabled={searching}
                />
              </div>
              <div className="flex gap-[10px] shrink-0 mb-[18px]">
                <Button
                  variant="primary"
                  type="button"
                  disabled={searching || !searchQuery.trim()}
                  onClick={handleSearch}
                >
                  {searching ? "Searching…" : "Search"}
                </Button>
                {showSearchResults && (
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={handleClearSearch}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>

            {/* search results dropdown */}
            {showSearchResults && searchResults.length > 0 && (
              <div className="mt-[14px] border border-[#e8eaed] rounded-[10px] overflow-hidden">
                {/* results header */}
                <div className="bg-[#f7f8fa] border-b border-[#e8eaed] px-[16px] py-[10px]">
                  <span className="text-[#6b7a8d] text-[12px] font-semibold">
                    Search Results ({searchResults.length})
                  </span>
                </div>

                {/* results list */}
                <div className="max-h-[240px] overflow-y-auto divide-y divide-[#e8eaed]">
                  {searchResults.map((stock) => (
                    <div
                      key={stock.ticker}
                      className="flex items-center justify-between px-[16px] py-[11px] hover:bg-[#f7f8fa] transition-colors"
                    >
                      {/* ticker + name + exchange badge */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-[8px]">
                          <span
                            className="text-[#1e3a5f] font-bold"
                            style={{ fontSize: 14, fontFamily: "monospace" }}
                          >
                            {stock.ticker}
                          </span>
                          <span
                            className="bg-[#eef2ff] text-[#4338ca] font-semibold rounded-[4px] px-[7px] py-[2px]"
                            style={{ fontSize: 10.5 }}
                          >
                            {stock.exchange}
                          </span>
                        </div>
                        <p
                          className="text-[#6b7a8d] m-0 mt-[2px]"
                          style={{ fontSize: 12.5 }}
                        >
                          {stock.name}
                        </p>
                      </div>

                      {/* subscribe button */}
                      <Button
                        variant="primary"
                        type="button"
                        onClick={() => handleAddFromSearch(stock.ticker)}
                      >
                        + Subscribe
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* tip */}
            <p
              className="text-[#a3adb8] m-0 mt-[12px]"
              style={{ fontSize: 11 }}
            >
              💡 Search by company name (e.g., &quot;Apple&quot;) or ticker
              symbol (e.g., &quot;AAPL&quot;)
            </p>
          </div>

          {/* ── stock table ── */}
          <div className="bg-white rounded-[12px] border border-[#e8eaed] shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden shrink-0">
            {/* header row */}
            <div
              className="grid bg-[#f7f8fa] border-b border-[#e8eaed]"
              style={{
                gridTemplateColumns: "2.2fr 1fr 1fr 72px",
                padding: "11px 20px",
              }}
            >
              {["Stock", "Price", "Change", ""].map((header, i) => (
                <span
                  key={i}
                  className="text-[#a3adb8] uppercase tracking-[0.08em] font-bold"
                  style={{
                    fontSize: 10,
                    textAlign: i >= 1 && i <= 2 ? "right" : "left",
                  }}
                >
                  {header}
                </span>
              ))}
            </div>

            {/* rows or empty state */}
            {subscriptions.length === 0 ? (
              <div className="text-center py-[52px] px-5">
                <div className="flex items-center justify-center mx-auto mb-[14px] w-12 h-12 rounded-[12px] bg-[#f0f2f5]">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#a3adb8"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 17l4-4 4 4 4-6 4 3 3-4" />
                    <path d="M21 21H3" />
                  </svg>
                </div>
                <p className="text-[#1e3a5f] text-[14px] font-semibold m-0 mb-1">
                  No subscriptions yet
                </p>
                <p className="text-[#a3adb8] text-[13px] m-0">
                  Add a ticker above to start tracking
                </p>
              </div>
            ) : (
              subscriptions.map((sub, i) => (
                <StockRow
                  key={sub.ticker}
                  subscription={sub}
                  isLast={i === subscriptions.length - 1}
                  onRemove={handleRemove}
                />
              ))
            )}
          </div>
        </div>

        {/* ──────────── RIGHT COLUMN: AI Analysis — ENTIRELY NEW ──────────── */}
        <div className="self-start">
          <AiChatPanel stockCount={subscriptions.length} />
        </div>
      </div>

      {/* Confirm dialog for removing a subscription */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title="Unsubscribe"
        message={`Are you sure you want to unsubscribe from ${confirmDialog.ticker}?`}
        onConfirm={confirmRemove}
        onCancel={cancelRemove}
      />

      {/* NEW: Custom scrollbar styles for both columns */}
      <style>{`
        .scroll-panel::-webkit-scrollbar { width: 5px; }
        .scroll-panel::-webkit-scrollbar-track { background: transparent; }
        .scroll-panel::-webkit-scrollbar-thumb { background: #e8eaed; border-radius: 10px; }
        .scroll-panel::-webkit-scrollbar-thumb:hover { background: #a3adb8; }
    `}</style>
    </div>
  );
}
