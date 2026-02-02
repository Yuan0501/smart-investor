"use client";

/**
 * components/Logo.tsx
 *
 * Brand mark used in two sizes:
 *   • large={true}  → auth pages (34 px icon, 22 px text)
 *   • large={false} → nav bar    (26 px icon, 16 px text)  ← default
 *
 * The SVG is a simple upward-trending line chart inside a navy rounded square.
 */

interface LogoProps {
  large?: boolean;
}

export default function Logo({ large = false }: LogoProps) {
  const sz = large ? 34 : 26;

  return (
    <div className="flex items-center" style={{ gap: large ? 11 : 8 }}>
      {/* icon */}
      <svg width={sz} height={sz} viewBox="0 0 34 34" fill="none">
        <rect width="34" height="34" rx="9" fill="#1e3a5f" />
        <path
          d="M7 24L14 17L19 21L27 11"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22 11H27V16"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* brand name */}
      <span
        className="text-[#1e3a5f] font-bold tracking-[-0.03em]"
        style={{
          fontSize: large ? 22 : 16,
          fontFamily: "'Geist','SF Pro Display',system-ui,sans-serif",
        }}
      >
        SmartInvest
      </span>
    </div>
  );
}
