"use client";

import { useState } from "react";

/**
 * components/Input.tsx
 *
 * A labeled text input used on auth pages and the subscription search bar.
 *
 * Props:
 *   id          – links <label> htmlFor to <input> id
 *   label       – text shown above the input (omit for unlabeled search inputs)
 *   type        – "text" | "email" | "password"
 *   value / onChange – controlled value
 *   placeholder – ghost text
 *   required    – adds HTML required attribute
 *   disabled    – grays out the input
 *   mono        – when true, switches to SF Mono (used on password & ticker inputs)
 *
 * Focus behaviour:
 *   • Unfocused: warm grey fill (#f4f6f8), neutral border (#e8eaed).
 *   • Focused:   white fill, navy border (#1e3a5f), a soft navy ring (3 px, 10 % opacity).
 *   Transition is 200 ms so the shift feels responsive but not jarring.
 */

interface InputProps {
  id?: string;
  label?: string;
  type?: "text" | "email" | "password";
  value: string;
  onChange: (value: string) => void;
  onKeyPress?: (e: React.KeyboardEvent) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  mono?: boolean;
}

export default function Input({
  id,
  label,
  type = "text",
  value,
  onChange,
  onKeyPress,
  placeholder,
  required,
  disabled,
  mono = false,
}: InputProps) {
  const [focused, setFocused] = useState(false);

  // password fields are always monospace; `mono` prop forces it for other types
  const useMono = mono || type === "password";

  return (
    <div className="mb-[18px]">
      {label && (
        <label
          htmlFor={id}
          className="block text-[13px] font-semibold text-[#1e3a5f] mb-[6px]"
        >
          {label}
        </label>
      )}

      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyPress={onKeyPress}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="w-full box-border outline-none text-[14px] text-[#1e3a5f] transition-all duration-200"
        style={{
          padding: "11px 14px",
          borderRadius: 8,
          background: focused ? "#fff" : "#f4f6f8",
          border: `1.5px solid ${focused ? "#1e3a5f" : "#e8eaed"}`,
          boxShadow: focused ? "0 0 0 3px rgba(30,58,95,0.1)" : "none",
          fontFamily: useMono ? "'SF Mono',monospace" : "inherit",
          opacity: disabled ? 0.5 : 1,
          cursor: disabled ? "not-allowed" : "text",
        }}
      />
    </div>
  );
}
