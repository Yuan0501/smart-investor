// web/app/components/NavBar.tsx

"use client";

import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import UserMenu from "./UserMenu";

/**
 * Shared navigation bar used across all authenticated pages.
 *
 * Layout:  [Logo] [Dashboard tab] [Subscriptions tab]  ............  [UserMenu avatar]
 *
 * Active tab is auto-detected from the current URL pathname.
 * Stock detail (/stocks/AAPL) and Profile (/profile) pages
 * show no active tab — they're "sub-pages", not top-level tabs.
 */

const TABS = [
  { label: "Dashboard", path: "/dashboard" },
  { label: "Subscriptions", path: "/subscriptions" },
];

export default function NavBar() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <nav
      className="bg-white border-b border-[#e8eaed] flex items-center justify-between px-7 shrink-0"
      style={{ height: 58 }}
    >
      {/* ── Left: Logo + Tabs ── */}
      <div className="flex items-center gap-5">
        <div
          className="cursor-pointer"
          onClick={() => router.push("/dashboard")}
        >
          <Logo />
        </div>

        <div className="flex gap-1">
          {TABS.map((tab) => {
            const isActive = pathname === tab.path;
            return (
              <button
                key={tab.path}
                onClick={() => router.push(tab.path)}
                className="border-none cursor-pointer transition-all duration-150"
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  padding: "6px 14px",
                  borderRadius: 8,
                  background: isActive ? "#eef0ff" : "transparent",
                  color: isActive ? "#7c3aed" : "#6b7a8d",
                  fontFamily: "'Geist','SF Pro Display',system-ui,sans-serif",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = "#f0f2f5";
                    e.currentTarget.style.color = "#1e3a5f";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.color = "#6b7a8d";
                  }
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Right: UserMenu (avatar + dropdown) ── */}
      <UserMenu />
    </nav>
  );
}
