"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import Logo from "../components/Logo";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";
import Spinner from "../components/Spinner";

import { fetchCurrentUser, updateCurrentUser } from "../services/userService";
import { removeAuthToken } from "../services/authService";

type AlertState = { type: "success" | "error"; message: string } | null;

export default function ProfilePage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<AlertState>(null);
  const router = useRouter();

  // Load user data on mount
  useEffect(() => {
    fetchCurrentUser()
      .then((user) => {
        setEmail(user.email);
        setFirstName(user.first_name || "");
        setLastName(user.last_name || "");
      })
      .catch((err) => {
        if (err.message.includes("Unauthorized")) {
          removeAuthToken();
          router.push("/login");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  // Auto-dismiss alert
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3200);
    return () => clearTimeout(timer);
  }, [alert]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateCurrentUser({
        first_name: firstName,
        last_name: lastName,
      });
      setAlert({ type: "success", message: "Profile updated successfully!" });
    } catch (err: any) {
      setAlert({
        type: "error",
        message: err.message || "Failed to update profile",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafaf8] flex items-center justify-center">
        <Spinner size="lg" label="Loading profile…" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#fafaf8]"
      style={{ fontFamily: "'Geist','SF Pro Display',system-ui,sans-serif" }}
    >
      {/* nav bar */}
      <nav
        className="bg-white border-b border-[#e8eaed] flex items-center justify-between px-7"
        style={{ height: 58 }}
      >
        <Logo />
        <Button
          variant="secondary"
          onClick={() => router.push("/subscriptions")}
        >
          ← Back
        </Button>
      </nav>

      {/* content */}
      <main className="max-w-[480px] mx-auto px-5 py-10">
        <h1 className="text-[22px] font-bold text-[#1e3a5f] mb-6">
          Profile Settings
        </h1>

        {alert && (
          <div className="mb-4">
            <Alert
              type={alert.type}
              message={alert.message}
              onDismiss={() => setAlert(null)}
            />
          </div>
        )}

        <Card variant="auth">
          {/* Email (read-only) */}
          <div className="mb-[18px]">
            <label className="block text-[13px] font-semibold text-[#1e3a5f] mb-[6px]">
              Email
            </label>
            <div className="text-[14px] text-[#6b7a8d] px-[13px] py-[10px] rounded-[8px] bg-[#f4f6f8] border border-[#e8eaed]">
              {email}
            </div>
          </div>

          {/* First Name */}
          <Input
            id="profile-first-name"
            label="First Name"
            type="text"
            value={firstName}
            onChange={setFirstName}
            placeholder="Enter your first name"
          />

          {/* Last Name */}
          <Input
            id="profile-last-name"
            label="Last Name"
            type="text"
            value={lastName}
            onChange={setLastName}
            placeholder="Enter your last name"
          />

          {/* Save button */}
          <div className="mt-2">
            <Button
              variant="primary"
              fullWidth
              disabled={saving}
              onClick={handleSave}
            >
              {saving ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
}
