"use client";

import { useEffect } from "react";

/**
 * components/Alert.tsx
 *
 * A compact banner that signals success or error.
 *
 * Props:
 *   type       – "success" | "error"
 *   message    – the text to display
 *   onDismiss  – called when the user clicks ×  (parent clears its state)
 *
 * Auto-dismiss:
 *   The parent Dashboard already sets a 3.2 s timer that calls onDismiss.
 *   This component does NOT set its own timer — keep dismiss logic in one place.
 *
 * Design details:
 *   • Background tint + matching border (green or red family).
 *   • A filled circle icon with a white check or ×.
 *   • Slides in with a short spring animation on mount.
 */

interface AlertProps {
  type: "success" | "error";
  message: string;
  onDismiss: () => void;
}

export default function Alert({ type, message, onDismiss }: AlertProps) {
  const isSuccess = type === "success";

  // colour palette
  const bg = isSuccess ? "bg-[#f0fdf4]" : "bg-[#fef2f2]";
  const border = isSuccess ? "border-[#bbf7d0]" : "border-[#fecaca]";
  const iconFill = isSuccess ? "#16a34a" : "#dc2626";
  const textColor = isSuccess ? "text-[#15803d]" : "text-[#b91c1c]";
  const dismissColor = isSuccess ? "#bbf7d0" : "#fecaca";

  return (
    <div
      className={`flex items-center gap-[10px] px-4 py-[11px] rounded-[10px] border ${bg} ${border} mb-5`}
      style={{ animation: "siAlertSlide .22s cubic-bezier(.34,1.56,.64,1)" }}
    >
      {/* icon circle */}
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        className="shrink-0"
      >
        <circle cx="9" cy="9" r="9" fill={iconFill} />
        {isSuccess ? (
          <path
            d="M5 9.5l3 3 5-5"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <>
            <path
              d="M6 6l6 6"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M12 6l-6 6"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>

      {/* message */}
      <span className={`flex-1 text-[13px] font-medium ${textColor}`}>
        {message}
      </span>

      {/* dismiss button */}
      <button
        onClick={onDismiss}
        className="bg-transparent border-none cursor-pointer leading-none text-[18px]"
        style={{ color: dismissColor }}
      >
        ×
      </button>

      {/* keyframes injected once — harmless if duplicated */}
      <style>{`@keyframes siAlertSlide{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}
