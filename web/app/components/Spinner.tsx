"use client";

/**
 * components/Spinner.tsx
 *
 * A simple CSS border-spinner.  The spinning border is navy (#1e3a5f)
 * and the static border is a pale navy tint so it reads clearly on both
 * the warm-white page background and inside white cards.
 *
 * Props:
 *   size  – "sm" (20 px) | "md" (32 px, default) | "lg" (48 px)
 *   label – optional text shown below the spinner
 */

interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  label?: string;
}

const SIZES: Record<string, string> = {
  sm: "w-5 h-5 border-2",
  md: "w-8 h-8 border-[3px]",
  lg: "w-12 h-12 border-4",
};

export default function Spinner({ size = "md", label }: SpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${SIZES[size]} rounded-full border-[#eef2f7] border-t-[#1e3a5f] animate-spin`}
      />
      {label && <span className="text-[13px] text-[#6b7a8d]">{label}</span>}
    </div>
  );
}
