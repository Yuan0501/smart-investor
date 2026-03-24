"use client";

import { useState, useRef, useEffect } from "react";
// ⚡ CHANGED: import from new chat service instead of old aiAnalysisService
// Old: import { analyzeTodayTrend } from "../services/aiAnalysisService";
import { sendChatMessage } from "../services/aiChatService";
// ⚡ CHANGED: use ChatMessage type instead of TodayTrendResponse
// Old: import { TodayTrendResponse } from "../types/aiAnalysis";
import { ChatMessage } from "../types/aiChat";
import AiMarkdown from "./AiMarkdown"; // ✅ KEPT: reused from old version

/**
 * components/AiChatPanel.tsx
 *
 * ⚡ CHANGED: Replaces the old one-shot AiAnalysisPanel with a multi-turn chat.
 *
 * Old flow:  click Analyze → GET /ai-analysis/today-trend → show static text
 * New flow:  click Analyze → POST /ai-chat/send → chat bubbles → user can keep asking
 */

interface AiChatPanelProps {
  stockCount: number; // ✅ KEPT: same prop as old version
}

export default function AiChatPanel({ stockCount }: AiChatPanelProps) {
  // ⚡ CHANGED: replaced old state with chat-oriented state
  // Old state:
  //   const [loading, setLoading] = useState(false);
  //   const [result, setResult] = useState<TodayTrendResponse | null>(null);
  //   const [error, setError] = useState<string | null>(null);
  //
  // New state:
  const [messages, setMessages] = useState<ChatMessage[]>([]); // 🆕 message list replaces single result
  const [sessionId, setSessionId] = useState<string | null>(null); // 🆕 track backend session ID
  const [inputValue, setInputValue] = useState(""); // 🆕 user text input
  const [sending, setSending] = useState(false); // renamed: loading → sending
  const [error, setError] = useState<string | null>(null); // ✅ KEPT

  // 🆕 refs for auto-scroll and auto-focus
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 🆕 Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 🆕 Focus input after AI responds
  useEffect(() => {
    if (!sending && sessionId) {
      inputRef.current?.focus();
    }
  }, [sending, sessionId]);

  // ⚡ CHANGED: handleAnalyze now sends a pre-built prompt via sendMessage
  // Old: called analyzeTodayTrend() which hit GET /ai-analysis/today-trend
  // New: sends a text message to POST /ai-chat/send with session_id=null
  async function handleAnalyze() {
    const firstMessage =
      "Please analyze today's trend for all my subscribed stocks. " +
      "Include market overview, individual performance, key signals, and short-term outlook.";
    await sendMessage(firstMessage, null);
  }

  // 🆕 Core function: send any message (initial analysis OR follow-up)
  async function sendMessage(message: string, currentSessionId: string | null) {
    if (!message.trim()) return;

    setSending(true);
    setError(null);

    // 🆕 Optimistic UI: show user message immediately before API responds
    const optimisticUserMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: message,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      // ⚡ CHANGED: call new chat API instead of old analysis API
      // Old: const data = await analyzeTodayTrend();
      //      setResult(data);
      // New:
      const response = await sendChatMessage({
        message: message,
        session_id: currentSessionId,
      });

      // 🆕 Replace optimistic messages with server-confirmed full list
      setMessages(response.messages);
      setSessionId(response.session_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get response");
      // 🆕 Rollback: remove optimistic message on failure
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
    } finally {
      setSending(false);
    }
  }

  // 🆕 Handle follow-up message from input box
  async function handleSend() {
    if (!inputValue.trim() || sending) return;
    const msg = inputValue;
    setInputValue("");
    await sendMessage(msg, sessionId);
  }

  // 🆕 Handle Enter key to send
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  // 🆕 Reset everything to start a fresh chat session
  function handleNewChat() {
    setMessages([]);
    setSessionId(null);
    setError(null);
    setInputValue("");
  }

  const isEmptyState = messages.length === 0 && !sending;

  return (
    <div className="flex flex-col gap-[14px]">
      {/* ⚡ CHANGED: Header — old "Analyze" button removed, "New Chat" button added */}
      <div className="flex items-center justify-between shrink-0">
        <h2 className="text-[18px] font-bold text-[#1e3a5f] m-0">
          🤖 AI Trend Analysis
        </h2>
        {/* 🆕 New Chat button — only visible when a session exists */}
        {/* Old: always showed "🚀 Analyze" button here */}
        {sessionId && (
          <button
            onClick={handleNewChat}
            className="text-[12px] font-semibold border-none rounded-lg cursor-pointer transition-all duration-200"
            style={{
              background: "#f0f2f5",
              color: "#6b7a8d",
              padding: "6px 12px",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#e8eaed";
              e.currentTarget.style.color = "#1e3a5f";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#f0f2f5";
              e.currentTarget.style.color = "#6b7a8d";
            }}
          >
            + New Chat
          </button>
        )}
      </div>

      {/* ⚡ CHANGED: Main content area completely restructured */}
      {/* Old: single card → loading shimmer / error / static AiMarkdown text */}
      {/* New: chat container → empty state / message bubbles + input box */}
      <div
        className="flex-1 flex flex-col bg-white rounded-[12px] overflow-hidden"
        style={{
          border: "1px solid #ddd6fe",
          boxShadow: "0 2px 12px rgba(124, 58, 237, 0.06)",
          minHeight: 420,
          maxHeight: "calc(100vh - 160px)",
        }}
      >
        {/* ── Empty state (similar style to old, but text/action changed) ── */}
        {isEmptyState && (
          <div className="flex-1 flex flex-col items-center justify-center px-5">
            {/* ✅ KEPT: same icon as old empty state */}
            <div
              className="flex items-center justify-center mx-auto"
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                marginBottom: 12,
                background: "#f5f3ff",
                border: "1px solid #ddd6fe",
              }}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#7c3aed"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <path d="M12 2L12 6M12 18L12 22M2 12L6 12M18 12L22 12M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93" />
              </svg>
            </div>
            {/* ⚡ CHANGED: text updated to mention follow-up capability */}
            <p className="text-[#1e3a5f] text-[13px] font-semibold m-0 mb-1">
              Start AI Analysis
            </p>
            <p
              className="text-[#a3adb8] text-[12px] m-0 mx-auto text-center"
              style={{ maxWidth: 280, lineHeight: 1.5 }}
            >
              Click below to analyze your {stockCount} subscribed stocks. You
              can ask follow-up questions after the analysis.
            </p>
            {/* ⚡ CHANGED: button now triggers chat flow instead of one-shot analysis */}
            <button
              onClick={handleAnalyze}
              disabled={sending || stockCount === 0}
              className="text-white border-none rounded-lg font-semibold transition-all duration-200 mt-4"
              style={{
                background:
                  stockCount === 0
                    ? "#a3adb8"
                    : "linear-gradient(135deg, #7c3aed, #a78bfa)",
                padding: "9px 24px",
                fontSize: 13,
                cursor: stockCount === 0 ? "not-allowed" : "pointer",
                boxShadow:
                  stockCount === 0
                    ? "none"
                    : "0 3px 10px rgba(124, 58, 237, 0.25)",
              }}
            >
              🚀 Analyze My Stocks
            </button>
          </div>
        )}

        {/* ====================================================================
            🆕 EVERYTHING BELOW IS NEW — replaces old static result display
            Old code was:
              {loading && <AiLoadingShimmer />}
              {error && <div>...</div>}
              {result && !loading && (
                <div>
                  <div>report header bar</div>
                  <div><AiMarkdown text={result.analysis} /></div>
                </div>
              )}
            New code: scrollable message list + typing indicator + input box
            ==================================================================== */}
        {!isEmptyState && (
          <>
            {/* 🆕 Messages list — replaces old single <AiMarkdown> block */}
            <div
              className="flex-1 overflow-auto scroll-panel"
              style={{ padding: "16px 18px" }}
            >
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}

              {/* 🆕 Typing indicator while waiting for AI response */}
              {sending &&
                messages.length > 0 &&
                messages[messages.length - 1].role === "user" && (
                  <TypingIndicator />
                )}

              {/* ✅ KEPT: error display (same style as old version) */}
              {error && (
                <div
                  className="flex items-center gap-2 rounded-lg mt-2"
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    padding: "10px 14px",
                  }}
                >
                  <span>⚠️</span>
                  <span className="text-[12px] font-medium text-[#dc2626]">
                    {error}
                  </span>
                </div>
              )}

              {/* 🆕 Invisible anchor for auto-scroll */}
              <div ref={messagesEndRef} />
            </div>

            {/* 🆕 INPUT AREA — entirely new, did not exist in old version */}
            <div
              style={{
                padding: "12px 16px",
                borderTop: "1px solid #e8eaed",
                background: "#fafaf8",
              }}
            >
              <div className="flex gap-[10px] items-center">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a follow-up question..."
                  disabled={sending}
                  className="flex-1 text-[13px] outline-none border rounded-lg transition-all duration-200"
                  style={{
                    padding: "10px 14px",
                    borderColor: "#e8eaed",
                    background: "white",
                    color: "#1e3a5f",
                  }}
                  onFocus={(e) =>
                    (e.currentTarget.style.borderColor = "#a78bfa")
                  }
                  onBlur={(e) =>
                    (e.currentTarget.style.borderColor = "#e8eaed")
                  }
                />
                <button
                  onClick={handleSend}
                  disabled={sending || !inputValue.trim()}
                  className="border-none rounded-lg font-semibold text-white transition-all duration-200 shrink-0"
                  style={{
                    background:
                      sending || !inputValue.trim()
                        ? "#a3adb8"
                        : "linear-gradient(135deg, #7c3aed, #a78bfa)",
                    padding: "10px 18px",
                    fontSize: 13,
                    cursor:
                      sending || !inputValue.trim() ? "not-allowed" : "pointer",
                    boxShadow:
                      sending || !inputValue.trim()
                        ? "none"
                        : "0 3px 10px rgba(124, 58, 237, 0.25)",
                  }}
                >
                  {sending ? "..." : "Send"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// 🆕 ENTIRE COMPONENT IS NEW — chat bubble for each message
// Old version rendered everything in a single <AiMarkdown text={result.analysis} />
// New version renders each message as a separate bubble
function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div
      className="flex mb-3"
      style={{ justifyContent: isUser ? "flex-end" : "flex-start" }}
    >
      {/* AI avatar (only for assistant messages) */}
      {!isUser && (
        <div
          className="shrink-0 flex items-center justify-center"
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
            marginRight: 10,
            marginTop: 2,
            fontSize: 14,
          }}
        >
          🤖
        </div>
      )}

      <div
        style={{
          maxWidth: isUser ? "80%" : "92%",
          padding: isUser ? "10px 14px" : "12px 16px",
          borderRadius: isUser ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
          background: isUser ? "#1e3a5f" : "#f5f3ff",
          color: isUser ? "white" : "#374151",
          fontSize: 13,
          lineHeight: 1.6,
          border: isUser ? "none" : "1px solid #ddd6fe",
        }}
      >
        {/* ✅ KEPT: assistant messages still use AiMarkdown for rendering */}
        {isUser ? (
          <span>{message.content}</span>
        ) : (
          <AiMarkdown text={message.content} />
        )}
      </div>
    </div>
  );
}

// 🆕 ENTIRE COMPONENT IS NEW — animated dots while waiting for AI
// Old version used <AiLoadingShimmer /> (pulsing grey block)
// New version shows 3 bouncing dots inside a chat bubble shape
function TypingIndicator() {
  return (
    <div className="flex mb-3" style={{ justifyContent: "flex-start" }}>
      <div
        className="shrink-0 flex items-center justify-center"
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
          marginRight: 10,
          marginTop: 2,
          fontSize: 14,
        }}
      >
        🤖
      </div>
      <div
        className="flex items-center gap-1"
        style={{
          padding: "12px 18px",
          borderRadius: "14px 14px 14px 4px",
          background: "#f5f3ff",
          border: "1px solid #ddd6fe",
        }}
      >
        <span className="typing-dot" style={{ animationDelay: "0s" }} />
        <span className="typing-dot" style={{ animationDelay: "0.15s" }} />
        <span className="typing-dot" style={{ animationDelay: "0.3s" }} />
        <style>{`
          .typing-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #a78bfa;
            animation: typingBounce 1.2s infinite ease-in-out;
          }
          @keyframes typingBounce {
            0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
            40% { transform: scale(1); opacity: 1; }
          }
        `}</style>
      </div>
    </div>
  );
}
