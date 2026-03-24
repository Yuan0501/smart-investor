"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { fetchCurrentUser } from "../services/userService";
import { removeAuthToken } from "../services/authService";

export default function UserMenu() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Fetch user info on mount
  useEffect(() => {
    fetchCurrentUser()
      .then((user) => {
        const displayName = [user.first_name, user.last_name]
          .filter(Boolean)
          .join(" ");
        setName(displayName);
        setEmail(user.email);
      })
      .catch(() => {});
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Avatar initials: first letter of first & last name, or email
  const initials = name
    ? name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : email
    ? email[0].toUpperCase()
    : "U";

  return (
    <div ref={ref} className="relative">
      {/* Avatar button */}
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-center rounded-full cursor-pointer border-none transition-all duration-150"
        style={{
          width: 34,
          height: 34,
          background: "#1e3a5f",
          color: "#fff",
          fontSize: 13,
          fontWeight: 700,
          fontFamily: "'Geist','SF Pro Display',system-ui,sans-serif",
          letterSpacing: "0.02em",
          boxShadow: open ? "0 0 0 2px #fff, 0 0 0 4px #1e3a5f" : "none",
        }}
      >
        {initials}
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute right-0 bg-white rounded-[10px] border border-[#e8eaed] overflow-hidden"
          style={{
            top: 42,
            width: 220,
            boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
            zIndex: 50,
          }}
        >
          {/* User info header */}
          <div className="px-4 py-3 border-b border-[#e8eaed]">
            <p className="text-[13px] font-semibold text-[#1e3a5f] m-0 truncate">
              {name || "No name set"}
            </p>
            <p className="text-[11.5px] text-[#a3adb8] m-0 mt-[2px] truncate">
              {email}
            </p>
          </div>

          {/* Menu items */}
          <div className="py-1">
            <button
              onClick={() => {
                setOpen(false);
                router.push("/profile");
              }}
              className="w-full text-left px-4 py-[9px] text-[13px] text-[#1e3a5f] bg-transparent border-none cursor-pointer hover:bg-[#f4f6f8] transition-colors duration-150"
            >
              Profile Settings
            </button>
            <button
              onClick={() => {
                setOpen(false);
                removeAuthToken();
                router.push("/login");
              }}
              className="w-full text-left px-4 py-[9px] text-[13px] text-[#dc2626] bg-transparent border-none cursor-pointer hover:bg-[#fef2f2] transition-colors duration-150"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
