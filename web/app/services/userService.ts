import { UserResponse, UserUpdate } from "../types/user";
import { getAuthToken } from "./authService";

const API_BASE_URL = "http://localhost:8000/api";

function getAuthHeaders(): HeadersInit {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

export async function fetchCurrentUser(): Promise<UserResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/user/me`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      throw new Error("Failed to fetch user data");
    }

    const data: UserResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching user data:", error);
    throw error;
  }
}

export async function updateCurrentUser(
  updateData: UserUpdate
): Promise<UserResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/users/me`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(updateData),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Unauthorized. Please login again.");
      }
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to update user data");
    }

    const data: UserResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error updating user data:", error);
    throw error;
  }
}
