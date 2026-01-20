"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchSubscriptions,
  addSubscription,
  removeSubscription,
} from "../services/subscriptionService";
import { Subscription } from "../types/subscription";

export default function SubscriptionsPage() {
  // State management
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newTicker, setNewTicker] = useState("");
  const [addingStock, setAddingStock] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const router = useRouter();

  // Load subscriptions when component mounts
  useEffect(() => {
    loadSubscriptions();
  }, []);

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

      // Redirect to login if unauthorized
      if (errorMessage.includes("Unauthorized")) {
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  }

  // Handle adding a new subscription
  async function handleAddSubscription(e: React.FormEvent) {
    e.preventDefault();

    if (!newTicker.trim()) {
      setError("Please enter a stock ticker");
      return;
    }

    try {
      setAddingStock(true);
      setError(null);
      setSuccessMessage(null);

      // Call backend API to add subscription
      const message = await addSubscription(newTicker.trim());

      // Show success message
      setSuccessMessage(message);
      setNewTicker(""); // Clear input field

      // Reload subscriptions to show the new one
      await loadSubscriptions();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to add subscription";
      setError(errorMessage);
    } finally {
      setAddingStock(false);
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

      // Call backend API to remove subscription
      const message = await removeSubscription(ticker);

      // Show success message
      setSuccessMessage(message);

      // Reload subscriptions to reflect removal
      await loadSubscriptions();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to remove subscription";
      setError(errorMessage);
    }
  }

  // Handle logout
  function handleLogout() {
    localStorage.removeItem("token");
    router.push("/login");
  }

  // Render loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your subscriptions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">
            My Stock Subscriptions
          </h1>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Error Message Display */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded relative">
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline">{error}</span>
            <button
              onClick={() => setError(null)}
              className="absolute top-0 right-0 px-4 py-3"
            >
              <span className="text-2xl">&times;</span>
            </button>
          </div>
        )}

        {/* Success Message Display */}
        {successMessage && (
          <div className="mb-6 bg-green-50 border border-green-400 text-green-700 px-4 py-3 rounded relative">
            <span className="block sm:inline">{successMessage}</span>
            <button
              onClick={() => setSuccessMessage(null)}
              className="absolute top-0 right-0 px-4 py-3"
            >
              <span className="text-2xl">&times;</span>
            </button>
          </div>
        )}

        {/* Add Subscription Form */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Add New Subscription
          </h2>
          <form onSubmit={handleAddSubscription} className="flex gap-4">
            <input
              type="text"
              value={newTicker}
              onChange={(e) => setNewTicker(e.target.value.toUpperCase())}
              placeholder="Enter stock ticker (e.g., AAPL)"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={addingStock}
            />
            <button
              type="submit"
              disabled={addingStock}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition"
            >
              {addingStock ? "Adding..." : "Add Stock"}
            </button>
          </form>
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
                className="mx-auto h-12 w-12 text-gray-400"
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
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                No subscriptions yet
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Get started by adding your first stock subscription above.
              </p>
            </div>
          ) : (
            /* Subscriptions Grid */
            <div className="divide-y divide-gray-200">
              {subscriptions.map((sub) => (
                <SubscriptionCard
                  key={sub.ticker}
                  subscription={sub}
                  onRemove={handleRemoveSubscription}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// Individual subscription card component
interface SubscriptionCardProps {
  subscription: Subscription;
  onRemove: (ticker: string) => void;
}

function SubscriptionCard({ subscription, onRemove }: SubscriptionCardProps) {
  // Determine if price changed positively or negatively for color coding
  const isPositive = subscription.changePercent.startsWith("+");
  const isNegative = subscription.changePercent.startsWith("-");
  const changeColor = isPositive
    ? "text-green-600"
    : isNegative
    ? "text-red-600"
    : "text-gray-600";

  // Format the subscription date for display
  const subscriptionDate = new Date(
    subscription.subscribed_at
  ).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="px-6 py-4 hover:bg-gray-50 transition">
      <div className="flex items-center justify-between">
        {/* Left side - Stock info */}
        <div className="flex-1">
          <div className="flex items-center gap-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                {subscription.ticker}
              </h3>
              <p className="text-sm text-gray-500">{subscription.name}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Subscribed on {subscriptionDate}
          </p>
        </div>

        {/* Middle - Price info */}
        <div className="flex items-center gap-8 mr-8">
          <div className="text-right">
            <p className="text-sm text-gray-500">Current Price</p>
            <p className="text-xl font-bold text-gray-900">
              {typeof subscription.currentPrice === "number"
                ? `$${subscription.currentPrice.toFixed(2)}`
                : subscription.currentPrice}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Change</p>
            <p className={`text-xl font-bold ${changeColor}`}>
              {subscription.changePercent}
            </p>
          </div>
        </div>

        {/* Right side - Remove button */}
        <button
          onClick={() => onRemove(subscription.ticker)}
          className="px-4 py-2 bg-red-100 text-red-600 rounded-md hover:bg-red-200 transition font-medium"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
