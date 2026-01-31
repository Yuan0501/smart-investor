// This file handles all API calls related to subscriptions
// It uses the stored JWT token for authentication

import {
  Subscription,
  SubscriptionsResponse,
  SubscriptionActionResponse,
  StockSearchResult,
  StockSearchResponse,
} from "../types/subscription";
import { getAuthToken } from "./authService";

const API_BASE_URL = "http://localhost:8000/api";

// Helper function to create authorized headers
function getAuthHeaders(): HeadersInit {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

// Fetch all subscriptions for the current user
export async function fetchSubscriptions(): Promise<Subscription[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/subscription/`, {
      method: "GET",
      headers: getAuthHeaders(),
      credentials: "include",
    });

    if (!response.ok) {
      // Handle unauthorized or other errors
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      throw new Error("Failed to fetch subscriptions");
    }

    const data: SubscriptionsResponse = await response.json();
    return data.subscriptions;
  } catch (error) {
    console.error("Error fetching subscriptions:", error);
    throw error;
  }
}

// Add a new subscription by ticker symbol
export async function addSubscription(ticker: string): Promise<string> {
  try {
    const response = await fetch(`${API_BASE_URL}/subscription/${ticker}`, {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
    });

    if (!response.ok) {
      const errorData = await response.json();
      // Backend returns detailed error messages
      throw new Error(errorData.detail || "Failed to add subscription");
    }

    const data: SubscriptionActionResponse = await response.json();
    return data.message;
  } catch (error) {
    console.error("Error adding subscription:", error);
    throw error;
  }
}

// Remove a subscription by ticker symbol
export async function removeSubscription(ticker: string): Promise<string> {
  try {
    const response = await fetch(`${API_BASE_URL}/subscription/${ticker}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
      credentials: "include",
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to remove subscription");
    }

    const data: SubscriptionActionResponse = await response.json();
    return data.message;
  } catch (error) {
    console.error("Error removing subscription:", error);
    throw error;
  }
}

// Search for stocks by name or ticker
export async function searchStocks(
  query: string,
  limit: number = 10
): Promise<StockSearchResult[]> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/subscription/search?q=${encodeURIComponent(
        query
      )}&limit=${limit}`,
      {
        method: "GET",
        headers: getAuthHeaders(),
        credentials: "include",
      }
    );

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to search stocks");
    }

    const data: StockSearchResponse = await response.json();
    return data.results;
  } catch (error) {
    console.error("Error searching stocks:", error);
    throw error;
  }
}
