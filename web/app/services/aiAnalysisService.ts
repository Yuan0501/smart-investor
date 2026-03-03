// Service for AI stock trend analysis
// Calls the backend POST /api/ai-analysis/today-trend endpoint

import { TodayTrendResponse } from "../types/aiAnalysis";
import { getAuthToken } from "./authService";

const API_BASE_URL = "http://localhost:8000/api";

// Helper to build authorized headers
function getAuthHeaders(): HeadersInit {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

// Trigger AI analysis for the user's subscribed stocks
export async function analyzeTodayTrend(): Promise<TodayTrendResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/ai-analysis/today-trend`, {
      method: "GET",
      headers: getAuthHeaders(),
      credentials: "include",
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      const errorData = await response.json();
      throw new Error(errorData.detail || "Analysis failed");
    }

    return response.json();
  } catch (error) {
    console.error("Error analyzing today trend:", error);
    throw error;
  }
}
