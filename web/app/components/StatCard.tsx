"use client";

/**
 * components/StatCard.tsx
 *
 * A small summary card shown in a 3-column row at the top of the dashboard.
 *
 * Visual structure (top → bottom):
 *   ┌────────────────────────┐
 *   │ ████ ← 3 px accent stripe (navy / green / red)
 *   │                        │
 *   │  LABEL (uppercase)     │  ← 10.5 px, subtle grey
 *   │  $123,456.78           │  ← 23 px bold navy
 *   │  5 stocks              │  ← 11.5 px, subtle grey
 *   └────────────────────────┘
 *
 * Props:
 *   label  – e.g. "Portfolio Value"
 *   value  – formatted string, e.g. "$123,456.78" or "3"
 *   sub    – small supporting line, e.g. "5 stocks" or "today"
 *   accent – hex colour for the top stripe:
 *              "#1e3a5f" (navy)   → Portfolio Value
 *              "#16a34a" (green)  → Gainers
 *              "#dc2626" (red)    → Losers
 */

interface StatCardProps {
  label: string;
  value: string;
  sub: string;
  accent: string;
}

export default function StatCard({ label, value, sub, accent }: StatCardProps) {
  return (
    <div
      className="relative overflow-hidden bg-white rounded-[12px] border border-[#e8eaed] shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
      style={{ padding: "20px 22px" }}
    >
      {/* top accent stripe */}
      <div
        className="absolute top-0 left-0 right-0"
        style={{ height: 3, background: accent }}
      />

      {/* label */}
      <p
        className="text-[#a3adb8] uppercase tracking-[0.07em] font-bold m-0 mb-[7px]"
        style={{ fontSize: 10.5 }}
      >
        {label}
      </p>

      {/* value */}
      <p
        className="text-[#1e3a5f] font-bold tracking-[-0.02em] m-0"
        style={{ fontSize: 23 }}
      >
        {value}
      </p>

      {/* sub-line */}
      <p className="text-[#a3adb8] m-0 mt-[3px]" style={{ fontSize: 11.5 }}>
        {sub}
      </p>
    </div>
  );
}
