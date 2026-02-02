"use client";

import { ReactNode } from "react";

/**
 * components/Card.tsx
 *
 * A white container with a soft border and shadow.  Two variants:
 *
 *   auth    – taller border-radius (14 px), generous padding (32 px),
 *             slightly stronger shadow.  Wraps the login / register forms.
 *
 *   section – standard radius (12 px), tighter padding (18 px),
 *             lighter shadow.  Wraps dashboard sections like the search bar
 *             or the stock table.
 *
 * Both share the same warm border (#e8eaed) and white background.
 * Shadows are kept intentionally subtle — max 6 % opacity — so cards
 * feel like they float rather than cast hard edges.
 */

interface CardProps {
  variant?: "auth" | "section";
  children: ReactNode;
  className?: string;
}

export default function Card({
  variant = "section",
  children,
  className = "",
}: CardProps) {
  const base = "bg-white border border-[#e8eaed]";

  const styles =
    variant === "auth"
      ? "rounded-[14px] p-8 shadow-[0_2px_16px_rgba(0,0,0,0.06)]"
      : "rounded-[12px] p-[18px] shadow-[0_1px_3px_rgba(0,0,0,0.04)]";

  return <div className={`${base} ${styles} ${className}`}>{children}</div>;
}
