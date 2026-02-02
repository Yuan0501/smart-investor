/**
 * styles/theme.ts
 *
 * Single source of truth for the light, refined design system.
 *
 * Design decisions:
 *   • Warm white (#fafaf8) base — feels softer than pure #fff pages.
 *   • Deep navy (#1e3a5f) is the only brand colour; it appears on logos,
 *     headings, focus rings, and primary buttons.  Nothing else competes.
 *   • Green (#16a34a) and red (#dc2626) are reserved exclusively for
 *     price signals (gain / loss).  They never appear on buttons or links.
 *   • Shadows are intentionally soft (max 6 % opacity) so cards float
 *     rather than loom.
 *   • Monospace font family is listed separately because it is only used
 *     on numeric columns and ticker inputs — never on body copy.
 *
 * Why .ts instead of CSS variables?
 *   Tailwind scans source files for full class-name strings at build time.
 *   Assembling classes at runtime (`bg-${x}-500`) breaks that scan.
 *   Exporting complete class strings keeps them statically analysable
 *   while still giving us a single place to change the palette.
 */

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------
export const colors = {
  // ── Brand / primary ──────────────────────────────────────────────────────
  // Used on: logo, headings, primary buttons, input focus rings, nav links.
  primary: {
    bg: "bg-[#1e3a5f]",
    bgHover: "bg-[#16304f]", // 12 % darker
    bgDisabled: "bg-[#1e3a5f] opacity-50",
    text: "text-[#1e3a5f]",
    textHover: "hover:text-[#16304f]",
    ring: "focus:ring-[#1e3a5f]",
    light: "bg-[#eef2f7]", // very pale navy tint
    border: "border-[#c5d3e3]", // muted navy border
  },

  // ── Danger / destructive ─────────────────────────────────────────────────
  // Used on: error alerts, remove-button hover, loss price text.
  danger: {
    bg: "bg-[#fef2f2]",
    bgHover: "bg-[#fee2e2]",
    text: "text-[#dc2626]",
    textHover: "hover:text-[#b91c1c]",
    light: "bg-[#fef2f2]",
    border: "border-[#fecaca]",
    darkText: "text-[#b91c1c]",
  },

  // ── Success / positive feedback ──────────────────────────────────────────
  // Used on: success alerts, gain price text, stat-card accent.
  success: {
    light: "bg-[#f0fdf4]",
    border: "border-[#bbf7d0]",
    text: "text-[#15803d]",
    textHover: "hover:text-[#166534]",
  },

  // ── Price signals (table columns only) ───────────────────────────────────
  positive: {
    text: "text-[#16a34a]",
    dimText: "text-[#86efac]", // lighter shade for abs-change sub-line
  },
  negative: {
    text: "text-[#dc2626]",
    dimText: "text-[#fca5a5]",
  },

  // ── Neutral greys ────────────────────────────────────────────────────────
  neutral: {
    muted: "text-[#6b7a8d]", // secondary copy
    subtle: "text-[#a3adb8]", // placeholders, dates, table headers
    border: "border-[#e8eaed]", // default card / input border
    inputBg: "bg-[#f4f6f8]", // unfocused input fill
    headerBg: "bg-[#f7f8fa]", // table header row
  },
};

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
export const layout = {
  /** Full-viewport auth pages — warm white, vertically centred */
  authPage:
    "min-h-screen flex flex-col items-center justify-center bg-[#fafaf8] px-4 py-12",
  /** Main content pages */
  mainPage: "min-h-screen bg-[#fafaf8]",
  /** Narrow card wrapper on auth pages (max 384 px) */
  authContainer: "w-full max-w-[384px]",
  /** Main content max-width (matches preview's 860 px) */
  mainContainer: "max-w-[860px] mx-auto px-5 py-8 box-border",
};

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------
export const card = {
  /** Base card style — used everywhere */
  base: "bg-white rounded-[12px] border border-[#e8eaed] shadow-[0_1px_3px_rgba(0,0,0,0.04)_0_2px_16px_rgba(0,0,0,0.06)]",
  /** Auth card — slightly taller radius + generous padding */
  auth: "bg-white rounded-[14px] border border-[#e8eaed] shadow-[0_2px_16px_rgba(0,0,0,0.06)] p-8",
  /** Section card on dashboard (tighter shadow) */
  section:
    "bg-white rounded-[12px] border border-[#e8eaed] shadow-[0_1px_3px_rgba(0,0,0,0.04)] p-[18px]",
};

// ---------------------------------------------------------------------------
// Typography
// ---------------------------------------------------------------------------
export const typography = {
  /** Page / section headings */
  pageTitle: "text-[#1e3a5f] text-2xl font-bold tracking-[-0.02em]",
  sectionTitle: "text-[#1e3a5f] text-lg font-semibold",
  /** Form labels */
  label: "block text-[13px] font-semibold text-[#1e3a5f] mb-[6px]",
  /** Secondary body text */
  muted: "text-[14px] text-[#6b7a8d]",
  /** Clickable text links (navy, underlined) */
  link: "text-[#1e3a5f] font-semibold underline underline-offset-[2px] cursor-pointer hover:text-[#16304f]",
  /** Monospace family — prices, tickers, password inputs */
  mono: "font-['SF_Mono',monospace]",
};
