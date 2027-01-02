"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { useApp } from "@/components/app-providers";
import { BrandMark } from "@/components/brand-mark";
import { LanguageToggle, ThemeToggle } from "@/components/ui-controls";

export function ChangePasswordView({ mustChange }: { mustChange: boolean }) {
  const router = useRouter();
  const { dict } = useApp();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError(dict.password.mismatch);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(mustChange ? {} : { currentPassword }),
          newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === "INVALID_CREDENTIALS") setError(dict.password.wrongCurrent);
        else setError(dict.common.unexpectedError);
        return;
      }
      setSuccess(true);
      setTimeout(() => {
        router.push(data.redirectTo || "/dashboard");
        router.refresh();
      }, 600);
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg text-text cream-grid-bg flex flex-col">
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center">
            <BrandMark className="w-5 h-5" />
          </div>
          <span className="font-display text-lg font-semibold">{dict.appName}</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md ticket-frame rounded-2xl p-6 sm:p-8 bg-surface">
          <div className="w-11 h-11 rounded-lg bg-primary-soft text-primary flex items-center justify-center mb-4">
            <KeyRound className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <h1 className="font-display text-2xl font-semibold text-text mb-1">
            {dict.password.title}
          </h1>
          <p className="text-sm text-muted mb-6">
            {mustChange ? dict.password.forceSubtitle : dict.password.subtitle}
          </p>

          {success ? (
            <div className="p-4 rounded-xl border border-success/35 bg-success-soft text-success text-sm flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0" strokeWidth={1.75} />
              <span>{dict.password.success}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl border border-danger/35 bg-danger-soft text-danger text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>{error}</span>
                </div>
              )}

              {!mustChange && (
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    {dict.password.currentPassword}
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  {dict.password.newPassword}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  {dict.password.confirmPassword}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-lg bg-primary text-white text-base font-medium hover:bg-primary-hover inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
                <span>{loading ? dict.password.saving : dict.password.submit}</span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
