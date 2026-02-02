"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "../services/loginService";
import { saveAuthToken } from "../services/authService";
import { LoginCredentials } from "../types/auth";

import Logo from "../components/Logo";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // get backend api
      const credentials: LoginCredentials = {
        username: email,
        password: password,
      };

      // call login service
      const data = await login(credentials);

      // save token in localStorage
      saveAuthToken(data.access_token);

      // redirect to home page
      router.push("/subscriptions");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to login");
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
            <Input
              id="login-email"
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              required
            />

            <Input
              id="login-password"
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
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
                {loading ? "Signing in…" : "Sign In"}
              </Button>
            </div>
          </form>

          {/* sign-up link */}
          <p
            className="text-center text-[13px] text-[#6b7a8d]"
            style={{ marginTop: 22 }}
          >
            No account?{" "}
            <span
              className="text-[#1e3a5f] font-semibold underline underline-offset-[2px] cursor-pointer hover:text-[#16304f]"
              onClick={() => router.push("/register")}
            >
              Sign up
            </span>
          </p>
        </Card>
      </div>
    </div>
  );
}
