"use client";

import { useState } from "react";

/**
 * components/Button.tsx
 *
 * Three visual variants, all sharing the same size/radius system:
 *
 *   primary   – solid navy fill, white text.  Used for "Sign In", "Create Account",
 *               "+ Subscribe".  On hover a soft navy shadow lifts the button slightly.
 *
 *   secondary – transparent fill, neutral border.  Used for "Logout".
 *               On hover the border and text shift to navy.
 *
 *   danger    – transparent fill, invisible border at rest.  Used for the "Remove"
 *               column in the stock table.  Only reveals its red styling on hover
 *               so it stays visually quiet when not in use.
 *
 * Props:
 *   variant   – "primary" | "secondary" | "danger"   (default: "primary")
 *   type      – "button" | "submit"                   (default: "button")
 *   fullWidth – stretches to 100 % container width (auth pages)
 *   disabled  – dims + disables the button
 *   onClick
 *   children
 */

import { ReactNode } from "react";

interface ButtonProps {
  variant?: "primary" | "secondary" | "danger";
  type?: "button" | "submit";
  fullWidth?: boolean;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}

export default function Button({
  variant = "primary",
  type = "button",
  fullWidth = false,
  disabled = false,
  onClick,
  children,
}: ButtonProps) {
  const [hovered, setHovered] = useState(false);

  // ── primary ──
  if (variant === "primary") {
    return (
      <button
        type={type}
        disabled={disabled}
        onClick={onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="border-none text-white text-[14px] font-semibold transition-all duration-200 cursor-pointer disabled:cursor-wait"
        style={{
          width: fullWidth ? "100%" : undefined,
          padding: "12px 22px",
          borderRadius: 8,
          background: hovered && !disabled ? "#16304f" : "#1e3a5f",
          boxShadow:
            hovered && !disabled ? "0 4px 14px rgba(30,58,95,0.25)" : "none",
          opacity: disabled ? 0.6 : 1,
        }}
      >
        {children}
      </button>
    );
  }

  // ── secondary ──
  if (variant === "secondary") {
    return (
      <button
        type={type}
        disabled={disabled}
        onClick={onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="bg-transparent text-[13px] font-medium transition-all duration-[180ms] cursor-pointer"
        style={{
          padding: "6px 16px",
          borderRadius: 7,
          border: `1px solid ${hovered ? "#1e3a5f" : "#e8eaed"}`,
          color: hovered ? "#1e3a5f" : "#6b7a8d",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        {children}
      </button>
    );
  }

  // ── danger ──
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="text-[11px] font-semibold transition-all duration-[150ms] cursor-pointer whitespace-nowrap"
      style={{
        padding: "5px 10px",
        borderRadius: 6,
        background: hovered ? "rgba(220,38,38,0.07)" : "transparent",
        border: `1px solid ${hovered ? "rgba(220,38,38,0.2)" : "transparent"}`,
        color: hovered ? "#dc2626" : "#e8eaed",
      }}
    >
      {children}
    </button>
  );
}
