import {
  StockDetails,
  StockHistoryResponse,
  TimePeriod,
  StockNewsResponse,
} from "../types/stock";

import { API_BASE_URL } from "./apiConfig";

function getAuthToken(): string | null {
  return localStorage.getItem("access_token");
}

function getAuthHeaders(): HeadersInit {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

export async function fetchStockDetails(symbol: string): Promise<StockDetails> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/stocks/${encodeURIComponent(symbol)}/details`,
      {
        method: "GET",
        headers: getAuthHeaders(),
        credentials: "include",
      }
    );

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please log in again.");
      }
      throw new Error(`Failed to fetch stock details for ${symbol}`);
    }
    return response.json();
  } catch (error) {
    console.error("Error fetching stock details:", error);
    throw error;
  }
}

export async function fetchStockHistory(
  symbol: string,
  period: TimePeriod = "1d"
): Promise<StockHistoryResponse> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/stocks/${encodeURIComponent(symbol)}/history?period=${period}`,
      {
        method: "GET",
        headers: getAuthHeaders(),
        credentials: "include",
      }
    );

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please log in again.");
      }
      throw new Error(`Failed to fetch stock history for ${symbol}`);
    }
    return response.json();
  } catch (error) {
    console.error("Error fetching stock history:", error);
    throw error;
  }
}

export async function fetchStockNews(
  symbol: string,
  limit: number = 10
): Promise<StockNewsResponse> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/stocks/${encodeURIComponent(symbol)}/news?limit=${limit}`,
      {
        method: "GET",
        headers: getAuthHeaders(),
        credentials: "include",
      }
    );

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please log in again.");
      }
      throw new Error(`Failed to fetch stock news for ${symbol}`);
    }
    return response.json();
  } catch (error) {
    console.error("Error fetching stock news:", error);
    throw error;
  }
}
