export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface ChatSendRequest {
  message: string;
  session_id?: string | null;
  ticker?: string | null;
}

export interface ChatResponse {
  session_id: string;
  reply: string;
  messages: ChatMessage[];
}

export interface ChatSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface SessionMessagesResponse {
  session_id: string;
  title: string;
  messages: ChatMessage[];
}
