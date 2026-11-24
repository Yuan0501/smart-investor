"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "./Button";
import type { Subscription } from "../types/subscription";
import { priceUnit } from "../utils/format";

/**
 * components/StockRow.tsx
 *
 * Renders one row from a Subscription object returned by the backend.
 *
 * Up/down logic:
 *   priceChange starts with "+" → up (green)
 *   priceChange starts with "-" → down (red)
 *   anything else (e.g. "N/A") → neutral gray
 *
 * Visual details:
 *   • 3px colored left border (green/red/gray) to show direction at a glance
 *   • on hover the row background tints to match the border
 *   • the Remove button is nearly transparent until hover
 *
 * Grid columns (aligned with the header in subscriptions/page.tsx):
 *   2.2fr   1fr   1fr   1fr   72px
 *   Stock   Price Change Since Remove
 */

interface StockRowProps {
  subscription: Subscription;
  isLast?: boolean;
  onRemove: (ticker: string) => void;
}

export default function StockRow({
  subscription,
  isLast = false,
  onRemove,
}: StockRowProps) {
  const [hovered, setHovered] = useState(false);
  const router = useRouter();
  const { ticker, name, currentPrice, priceChange, subscribed_at } =
    subscription;

  // ── Up / down ──
  const isPositive = priceChange.startsWith("+");
  const isNegative = priceChange.startsWith("-");

  // Left border color
  const stripeColor = isPositive
    ? "#16a34a"
    : isNegative
    ? "#dc2626"
    : "#e8eaed";
  // Hover background
  const hoverBg = isPositive ? "#f0fdf4" : isNegative ? "#fef2f2" : "#f7f8fa";
  // badge
  const badgeBg = isPositive ? "#f0fdf4" : isNegative ? "#fef2f2" : "#f0f2f5";
  const badgeBorder = isPositive
    ? "#bbf7d0"
    : isNegative
    ? "#fecaca"
    : "#e8eaed";
  const badgeText = isPositive ? "#16a34a" : isNegative ? "#dc2626" : "#6b7a8d";
  // Change text color
  const changeColor = isPositive
    ? "#16a34a"
    : isNegative
    ? "#dc2626"
    : "#6b7a8d";

  // ── Formatting ──
  const priceDisplay =
    typeof currentPrice === "number"
      ? `${priceUnit(ticker)}${currentPrice.toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : currentPrice; // "N/A"

  const priceChangeDisplay =
    priceChange !== "N/A" ? `${priceChange}` : priceChange;

  // click to navigate to stock detail page
  const handleRowClick = () => {
    router.push(`/stocks/${ticker}`);
  };

  const handleRemoveClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRemove(ticker);
  };

  return (
    <div
      onClick={handleRowClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="grid items-center transition-colors duration-150 cursor-pointer"
      style={{
        gridTemplateColumns: "2.2fr 1fr 1fr 72px",
        padding: "13px 20px",
        borderBottom: isLast ? "none" : "1px solid #e8eaed",
        borderLeft: `3px solid ${stripeColor}`,
        background: hovered ? hoverBg : "#fff",
      }}
    >
      {/* ── Stock name block ── */}
      <div className="flex items-center gap-[11px]">
        {/* avatar badge */}
        <div
          className="flex items-center justify-center shrink-0"
          style={{
            width: 36,
            height: 36,
            borderRadius: 9,
            background: badgeBg,
            border: `1px solid ${badgeBorder}`,
          }}
        >
          <span
            className="font-bold"
            style={{
              fontSize: 10.5,
              color: badgeText,
              fontFamily: "monospace",
            }}
          >
            {ticker.slice(0, 2)}
          </span>
        </div>

        {/* ticker + company name */}
        <div>
          <p className="text-[#1e3a5f] text-[14px] font-semibold m-0">
            {ticker}
          </p>
          <p className="text-[#a3adb8] m-0" style={{ fontSize: 11.5 }}>
            {name}
          </p>
        </div>
      </div>

      {/* ── Price ── */}
      <p
        className="text-right text-[#1e3a5f] text-[14px] font-semibold m-0"
        style={{ fontFamily: "'SF Mono',monospace" }}
      >
        {priceDisplay}
      </p>

      {/* ── Change ── */}
      <p
        className="text-right font-semibold m-0"
        style={{ fontFamily: "monospace", fontSize: 13, color: changeColor }}
      >
        {priceChangeDisplay}
      </p>

      {/* ── Since ── */}
      {/* <p className="text-right text-[#a3adb8] m-0" style={{ fontSize: 11.5 }}>
        {sinceDisplay}
      </p> */}

      {/* ── Remove button ── */}
      <div className="flex justify-end">
        <Button variant="danger" onClick={handleRemoveClick}>
          Remove
        </Button>
      </div>
    </div>
  );
}
