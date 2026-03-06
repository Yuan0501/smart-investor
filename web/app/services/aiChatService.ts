import {
  ChatResponse,
  ChatSession,
  ChatMessage,
  SessionMessagesResponse,
} from "../types/aiChat";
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

export async function sendChatMessage(
  message: string,
  sessionId?: string | null
): Promise<ChatResponse> {
  const body: Record<string, unknown> = { message };
  if (sessionId) {
    body.session_id = sessionId;
  }

  const response = await fetch(`${API_BASE_URL}/ai-chat/send`, {
    method: "POST",
    headers: getAuthHeaders(),
    credentials: "include",
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    const errorData = await response.json();
    throw new Error(errorData.detail || "Failed to send message");
  }
  return response.json();
}

export async function getChatSessions(): Promise<ChatSession[]> {
  const response = await fetch(`${API_BASE_URL}/ai-chat/sessions`, {
    method: "GET",
    headers: getAuthHeaders(),
    credentials: "include",
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }

    throw new Error("Failed to fetch chat sessions");
  }
  return response.json();
}

export async function getSessionMessages(
  sessionId: string
): Promise<SessionMessagesResponse> {
  const response = await fetch(
    `${API_BASE_URL}/ai-chat/sessions/${sessionId}/messages`,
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
    throw new Error("Failed to fetch session messages");
  }

  return response.json();
}

export async function deleteChatSession(sessionId: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/ai-chat/sessions/${sessionId}`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
      credentials: "include",
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Unauthorized. Please login again.");
    }
    throw new Error("Failed to delete chat session");
  }
}
