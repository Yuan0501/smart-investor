"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { register } from "../services/registerService";
import { RegisterCredentials } from "../types/auth";

import Logo from "../components/Logo";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";

export default function RegisterPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Client-side validation
    if (!email || !password || !confirmPassword) {
      setError("Please fill in all fields");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setLoading(true);

    try {
      const credentials: RegisterCredentials = {
        email,
        password,
        first_name: firstName || undefined,
        last_name: lastName || undefined,
      };

      //access the register service
      await register(credentials);

      // Register successful, redirect to login page with a success message
      router.push("/login?registered=true");
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "An error occurred during registration"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#fafaf8] px-4 py-12">
      <div className="w-full max-w-[384px]">
        {/* logo + tagline */}
        <div className="text-center mb-9">
          <div className="flex justify-center mb-3">
            <Logo large />
          </div>
          <p className="text-[#6b7a8d] text-[14px] m-0">
            Track your investments, stay informed
          </p>
        </div>

        {/* form card */}
        <Card variant="auth">
          {error && (
            <Alert
              type="error"
              message={error}
              onDismiss={() => setError("")}
            />
          )}

          <form onSubmit={handleSubmit}>
            <div className="flex gap-3">
              <Input
                id="reg-first-name"
                label="First Name"
                type="text"
                value={firstName}
                onChange={setFirstName}
                placeholder="John"
              />
              <Input
                id="reg-last-name"
                label="Last Name"
                type="text"
                value={lastName}
                onChange={setLastName}
                placeholder="Doe"
              />
            </div>
            <Input
              id="reg-email"
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              required
            />

            <Input
              id="reg-password"
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
              required
            />

            <Input
              id="reg-confirm"
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="••••••••"
              required
            />

            <div className="mt-1">
              <Button
                variant="primary"
                type="submit"
                fullWidth
                disabled={loading}
              >
                {loading ? "Creating account…" : "Create Account"}
              </Button>
            </div>
          </form>

          {/* sign-in link */}
          <p
            className="text-center text-[13px] text-[#6b7a8d]"
            style={{ marginTop: 22 }}
          >
            Already have an account?{" "}
            <span
              className="text-[#1e3a5f] font-semibold underline underline-offset-[2px] cursor-pointer hover:text-[#16304f]"
              onClick={() => router.push("/login")}
            >
              Sign in
            </span>
          </p>
        </Card>
      </div>
    </div>
  );
}
