"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchSubscriptions,
  addSubscription,
  removeSubscription,
  searchStocks,
} from "../services/subscriptionService";
import { Subscription, StockSearchResult } from "../types/subscription";

export default function SubscriptionsPage() {
  // State management
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search related state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<StockSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const router = useRouter();

  // Load subscriptions when component mounts
  useEffect(() => {
    loadSubscriptions();
  }, []);

  // Auto-hide messages after 3 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // Fetch user's subscriptions from backend
  async function loadSubscriptions() {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchSubscriptions();
      setSubscriptions(data);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load subscriptions";
      setError(errorMessage);

      if (errorMessage.includes("Unauthorized")) {
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  }

  // Handle search input with debounce
  async function handleSearch() {
    const trimmedQuery = searchQuery.trim();

    if (!trimmedQuery) {
      setError("Please enter a search term");
      setShowSearchResults(false);
      return;
    }

    try {
      setSearching(true);
      setError(null);

      const results = await searchStocks(trimmedQuery);
      setSearchResults(results);
      setShowSearchResults(true);

      if (results.length === 0) {
        setError(
          `No stocks found for "${trimmedQuery}". Try a different search term or ticker symbol.`
        );
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Search failed";
      setError(errorMessage);
      setSearchResults([]);
      setShowSearchResults(false);
    } finally {
      setSearching(false);
    }
  }

  // Handle adding subscription from search results
  async function handleAddFromSearch(ticker: string, stockName: string) {
    try {
      setError(null);
      setSuccessMessage(null);

      // Call backend API to add subscription
      const message = await addSubscription(ticker);
      setSuccessMessage(message);

      // Clear search
      setSearchQuery("");
      setSearchResults([]);
      setShowSearchResults(false);

      // Reload subscriptions to show the new one
      await loadSubscriptions();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to add subscription";
      setError(errorMessage);
    }
  }

  // Handle removing a subscription
  async function handleRemoveSubscription(ticker: string) {
    if (!confirm(`Are you sure you want to unsubscribe from ${ticker}?`)) {
      return;
    }

    try {
      setError(null);
      setSuccessMessage(null);

      const message = await removeSubscription(ticker);
      setSuccessMessage(message);

      await loadSubscriptions();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to remove subscription";
      setError(errorMessage);
    }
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
    setError(null);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl text-gray-600">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          My Stock Subscriptions
        </h1>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4 flex justify-between items-center">
            <span>{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-red-700 hover:text-red-900"
            >
              <span className="text-2xl">&times;</span>
            </button>
          </div>
        )}

        {/* Success Message */}
        {successMessage && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4 flex justify-between items-center">
            <span>{successMessage}</span>
            <button
              onClick={() => setSuccessMessage(null)}
              className="text-green-700 hover:text-green-900"
            >
              <span className="text-2xl">&times;</span>
            </button>
          </div>
        )}

        {/* Search Section */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Search & Add Stocks
          </h2>

          {/* Search Input */}
          <div className="flex gap-3 mb-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Search by company name or ticker (e.g., Apple, AAPL, Tesla)"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={searching}
            />
            <button
              onClick={handleSearch}
              disabled={searching || !searchQuery.trim()}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition"
            >
              {searching ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Searching...
                </span>
              ) : (
                "Search"
              )}
            </button>
            {showSearchResults && (
              <button
                onClick={handleClearSearch}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition"
              >
                Clear
              </button>
            )}
          </div>

          {/* Search Results */}
          {showSearchResults && searchResults.length > 0 && (
            <div className="border border-gray-200 rounded-md overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <h3 className="text-sm font-medium text-gray-700">
                  Search Results ({searchResults.length})
                </h3>
              </div>
              <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                {searchResults.map((stock) => (
                  <div
                    key={stock.ticker}
                    className="px-4 py-3 hover:bg-gray-50 transition flex justify-between items-center"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-gray-900 text-lg">
                          {stock.ticker}
                        </span>
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {stock.exchange}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {stock.name}
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        handleAddFromSearch(stock.ticker, stock.name)
                      }
                      className="ml-4 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition flex items-center gap-2"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 4v16m8-8H4"
                        />
                      </svg>
                      Subscribe
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Tips */}
          <div className="mt-4 text-sm text-gray-500">
            <p>
              💡 Tips: Search by company name (e.g., "Apple") or ticker symbol
              (e.g., "AAPL")
            </p>
          </div>
        </div>

        {/* Subscriptions List */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">
              Your Stocks ({subscriptions.length})
            </h2>
          </div>

          {/* Empty State */}
          {subscriptions.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <svg
                className="mx-auto h-16 w-16 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                No subscriptions yet
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Get started by searching and adding your first stock above.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {subscriptions.map((sub) => (
                <div
                  key={sub.ticker}
                  className="px-6 py-4 hover:bg-gray-50 transition"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-lg font-bold text-gray-900">
                          {sub.ticker}
                        </h3>
                        <span
                          className={`text-sm font-semibold px-2 py-1 rounded ${
                            sub.changePercent.startsWith("+")
                              ? "bg-green-100 text-green-700"
                              : sub.changePercent.startsWith("-")
                              ? "bg-red-100 text-red-700"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {sub.changePercent}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{sub.name}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-sm text-gray-500">
                          Price:{" "}
                          <span className="font-semibold text-gray-900">
                            ${sub.currentPrice}
                          </span>
                        </span>
                        <span className="text-xs text-gray-400">
                          Subscribed:{" "}
                          {new Date(sub.subscribed_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveSubscription(sub.ticker)}
                      className="ml-4 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 transition"
                    >
                      Unsubscribe
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
