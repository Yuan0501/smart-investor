// components/StockAiChat.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import { sendChatMessage } from "../services/aiChatService";
import { ChatMessage } from "../types/aiChat";
import AiMarkdown from "./AiMarkdown";

interface StockAiChatProps {
  ticker: string;
  stockName: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function StockAiChat({
  ticker,
  stockName,
  isOpen,
  onClose,
}: StockAiChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  // Auto-trigger first analysis
  async function handleStartAnalysis() {
    if (hasStarted) return;
    setHasStarted(true);

    const firstMessage = `Analyze the recent trend of ${ticker} (${stockName}). Explain why the stock price is trending this way, identify the key news and events that are driving the movement, and assess their impact on the stock.`;
    await sendMessage(firstMessage);
  }

  async function sendMessage(messageText: string) {
    if (!messageText.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: messageText.trim(),
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const response = await sendChatMessage({
        message: messageText.trim(),
        session_id: sessionId,
        ticker: ticker,
      });

      setSessionId(response.session_id);
      setMessages(response.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get response");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  function handleNewChat() {
    setMessages([]);
    setSessionId(null);
    setHasStarted(false);
    setError(null);
    setInput("");
  }

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 z-40 transition-opacity duration-300"
        style={{ background: "rgba(0,0,0,0.25)", backdropFilter: "blur(2px)" }}
        onClick={onClose}
      />

      {/* Slide-in panel */}
      <div
        className="fixed top-0 right-0 z-50 h-full flex flex-col bg-[#fafaf8]"
        style={{
          width: "min(520px, 90vw)",
          boxShadow: "-4px 0 24px rgba(0,0,0,0.12)",
          animation: "slideIn .28s cubic-bezier(.34,1.56,.64,1)",
        }}
      >
        {/* Header */}
        <div
          className="shrink-0 flex items-center justify-between"
          style={{
            padding: "16px 20px",
            background: "linear-gradient(135deg, #f5f3ff 0%, #fafaf8 100%)",
            borderBottom: "1px solid #e8eaed",
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center"
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
                boxShadow: "0 2px 8px rgba(124,58,237,0.25)",
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M12 2L12 6M12 18L12 22M2 12L6 12M18 12L22 12M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93" />
              </svg>
            </div>
            <div>
              <p className="text-[#1e3a5f] text-[14px] font-bold m-0">
                AI Analysis &middot; {ticker}
              </p>
              <p className="text-[#a3adb8] m-0" style={{ fontSize: 11.5 }}>
                {stockName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* New Chat button */}
            {hasStarted && (
              <button
                onClick={handleNewChat}
                className="bg-transparent border border-[#ddd6fe] text-[#7c3aed] rounded-lg cursor-pointer transition-all duration-150 hover:bg-[#f5f3ff]"
                style={{ padding: "5px 10px", fontSize: 11, fontWeight: 600 }}
              >
                + New
              </button>
            )}
            {/* Close button */}
            <button
              onClick={onClose}
              className="bg-transparent border-none cursor-pointer flex items-center justify-center rounded-lg transition-colors duration-150 hover:bg-[#e8eaed]"
              style={{ width: 32, height: 32 }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6b7a8d"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-auto" style={{ padding: "16px 20px" }}>
          {/* Empty state - show start analysis CTA */}
          {!hasStarted && messages.length === 0 && (
            <div
              className="flex flex-col items-center justify-center h-full text-center"
              style={{ gap: 16 }}
            >
              <div
                className="flex items-center justify-center"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: "#f5f3ff",
                  border: "1px solid #ddd6fe",
                }}
              >
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#7c3aed"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </div>
              <div>
                <p className="text-[#1e3a5f] text-[14px] font-semibold m-0 mb-1">
                  AI-Powered Analysis
                </p>
                <p
                  className="text-[#a3adb8] m-0"
                  style={{ fontSize: 12.5, lineHeight: 1.6, maxWidth: 300 }}
                >
                  AI will search the latest news and data, analyze why {ticker}{" "}
                  is trending this way, and explain how key events impact the
                  stock price.
                </p>
              </div>
              <button
                onClick={handleStartAnalysis}
                className="text-white border-none rounded-lg font-semibold cursor-pointer transition-all duration-200 hover:opacity-90"
                style={{
                  background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
                  padding: "10px 24px",
                  fontSize: 13,
                  boxShadow: "0 3px 12px rgba(124,58,237,0.25)",
                  marginTop: 4,
                }}
              >
                Analyze {ticker}
              </button>
            </div>
          )}

          {/* Message list */}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
              style={{ marginBottom: 12 }}
            >
              {msg.role === "assistant" && (
                <div
                  className="shrink-0"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 8,
                    marginTop: 2,
                  }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M12 2L12 6M12 18L12 22M2 12L6 12M18 12L22 12" />
                  </svg>
                </div>
              )}

              <div
                className="rounded-xl"
                style={{
                  maxWidth: msg.role === "user" ? "75%" : "calc(100% - 40px)",
                  padding: msg.role === "user" ? "10px 14px" : "12px 16px",
                  background:
                    msg.role === "user"
                      ? "linear-gradient(135deg, #7c3aed, #a78bfa)"
                      : "#fff",
                  color: msg.role === "user" ? "#fff" : "#1e3a5f",
                  fontSize: 13,
                  lineHeight: 1.65,
                  border:
                    msg.role === "assistant" ? "1px solid #e8eaed" : "none",
                  boxShadow:
                    msg.role === "assistant"
                      ? "0 1px 4px rgba(0,0,0,0.04)"
                      : "0 2px 8px rgba(124,58,237,0.2)",
                }}
              >
                {msg.role === "assistant" ? (
                  <AiMarkdown text={msg.content} />
                ) : (
                  <span style={{ whiteSpace: "pre-wrap" }}>{msg.content}</span>
                )}
              </div>
            </div>
          ))}

          {/* Loading indicator */}
          {loading && (
            <div className="flex justify-start" style={{ marginBottom: 12 }}>
              <div
                className="shrink-0"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 8,
                  marginTop: 2,
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M12 2L12 6M12 18L12 22M2 12L6 12M18 12L22 12" />
                </svg>
              </div>
              <div
                className="rounded-xl bg-white border border-[#e8eaed] flex items-center gap-2"
                style={{ padding: "12px 16px" }}
              >
                <div className="flex gap-1">
                  <span
                    className="inline-block rounded-full bg-[#a78bfa]"
                    style={{
                      width: 6,
                      height: 6,
                      animation: "dotPulse 1.4s infinite ease-in-out",
                    }}
                  />
                  <span
                    className="inline-block rounded-full bg-[#a78bfa]"
                    style={{
                      width: 6,
                      height: 6,
                      animation: "dotPulse 1.4s infinite ease-in-out .2s",
                    }}
                  />
                  <span
                    className="inline-block rounded-full bg-[#a78bfa]"
                    style={{
                      width: 6,
                      height: 6,
                      animation: "dotPulse 1.4s infinite ease-in-out .4s",
                    }}
                  />
                </div>
                <span className="text-[#a3adb8]" style={{ fontSize: 12 }}>
                  Searching latest data and analyzing...
                </span>
              </div>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div
              className="flex items-center gap-2 rounded-lg"
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                padding: "10px 14px",
                marginBottom: 12,
              }}
            >
              <span>&#9888;</span>
              <span className="text-[12px] font-medium text-[#dc2626]">
                {error}
              </span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        {hasStarted && (
          <form
            onSubmit={handleSubmit}
            className="shrink-0 flex items-end gap-2"
            style={{
              padding: "12px 20px 16px",
              borderTop: "1px solid #e8eaed",
              background: "#fff",
            }}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a follow-up, e.g. How long can this momentum last?"
              disabled={loading}
              rows={1}
              className="flex-1 resize-none border border-[#e8eaed] rounded-lg text-[#1e3a5f] outline-none transition-all duration-150 focus:border-[#a78bfa] focus:ring-2 focus:ring-[#f5f3ff]"
              style={{
                padding: "10px 14px",
                fontSize: 13,
                lineHeight: 1.5,
                maxHeight: 100,
                fontFamily: "inherit",
                background: loading ? "#f7f8fa" : "#fff",
              }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = "auto";
                target.style.height = Math.min(target.scrollHeight, 100) + "px";
              }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="shrink-0 flex items-center justify-center border-none rounded-lg cursor-pointer transition-all duration-150"
              style={{
                width: 38,
                height: 38,
                background:
                  loading || !input.trim()
                    ? "#e8eaed"
                    : "linear-gradient(135deg, #7c3aed, #a78bfa)",
                cursor: loading || !input.trim() ? "not-allowed" : "pointer",
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke={loading || !input.trim() ? "#a3adb8" : "white"}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
              </svg>
            </button>
          </form>
        )}

        {/* Suggested follow-up questions */}
        {hasStarted && !loading && messages.length >= 2 && (
          <div
            className="shrink-0"
            style={{ padding: "0 20px 14px", background: "#fff" }}
          >
            <div className="flex flex-wrap gap-[6px]">
              {[
                `Is ${ticker} a buy right now?`,
                "What are the key risk factors?",
                "How does it compare to peers?",
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  disabled={loading}
                  className="bg-[#f5f3ff] text-[#7c3aed] border border-[#ddd6fe] rounded-full cursor-pointer transition-all duration-150 hover:bg-[#ede9fe]"
                  style={{
                    padding: "5px 12px",
                    fontSize: 11,
                    fontWeight: 500,
                    whiteSpace: "nowrap",
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Animations */}
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes dotPulse {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </>
  );
}
