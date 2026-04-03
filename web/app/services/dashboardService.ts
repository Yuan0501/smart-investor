import {
  DashboardOverviewResponse,
  DashboardNewsResponse,
  DashboardAiBriefResponse,
} from "../types/dashboard";

import { getAuthToken } from "./authService";
const API_BASE_URL = "http://localhost:8000/api";

function getAuthHeaders(): HeadersInit {
  const token = getAuthToken();
  return {
    "content-type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

export async function fetchDashboardOverview(): Promise<DashboardOverviewResponse> {
  const response = await fetch(`${API_BASE_URL}/dashboard/overview`, {
    method: "GET",
    headers: getAuthHeaders(),
    credentials: "include",
  });

  if (!response.ok) {
    if (response.status === 401)
      throw new Error("Unauthorized. Please login again.");
    throw new Error("Failed to fetch dashboard overview");
  }
  return response.json();
}

export async function fetchDashboardNews(
  limit: number = 8
): Promise<DashboardNewsResponse> {
  const response = await fetch(
    `${API_BASE_URL}/dashboard/news?limit=${limit}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
      credentials: "include",
    }
  );

  if (!response.ok) {
    if (response.status === 401)
      throw new Error("Unauthorized. Please login again.");
    throw new Error("Failed to fetch dashboard news");
  }

  return response.json();
}

export async function fetchDashboardAiBrief(): Promise<DashboardAiBriefResponse> {
  const response = await fetch(`${API_BASE_URL}/dashboard/ai-brief`, {
    method: "GET",
    headers: getAuthHeaders(),
    credentials: "include",
  });

  if (!response.ok) {
    if (response.status === 401)
      throw new Error("Unauthorized. Please login again.");
    throw new Error("Failed to fetch dashboard AI brief");
  }
  return response.json();
}
