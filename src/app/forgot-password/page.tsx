"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { useApp } from "@/components/app-providers";
import { BrandMark } from "@/components/brand-mark";
import { LanguageToggle, ThemeToggle } from "@/components/ui-controls";

export default function ForgotPasswordPage() {
  const { dict } = useApp();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === "EMAIL_NOT_CONFIGURED") setError(dict.auth.emailNotConfigured);
        else if (data.error === "RATE_LIMITED") setError(dict.auth.rateLimited);
        else if (data.error === "DATABASE_NOT_CONFIGURED") setError(dict.common.dbNotConfiguredBody);
        else setError(dict.common.unexpectedError);
        return;
      }
      setSent(true);
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg text-text cream-grid-bg flex flex-col">
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
        <Link href="/login" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center">
            <BrandMark className="w-5 h-5" />
          </div>
          <span className="font-display text-lg font-semibold">{dict.appName}</span>
        </Link>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md ticket-frame rounded-2xl p-6 sm:p-8 bg-surface">
          <h1 className="font-display text-2xl font-semibold text-text mb-1.5">
            {dict.auth.forgotTitle}
          </h1>
          <p className="text-sm text-muted mb-6">{dict.auth.forgotSubtitle}</p>

          {sent ? (
            <div className="p-4 rounded-xl border border-success/35 bg-success-soft text-success text-sm flex items-start gap-2.5 mb-6">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{dict.auth.resetLinkSent}</span>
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

              <div>
                <label htmlFor="forgot-email" className="block text-sm font-medium text-text mb-1.5">
                  {dict.auth.email}
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={dict.auth.emailPlaceholder}
                  className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text text-base focus:border-primary focus:bg-surface transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-lg bg-primary text-white text-base font-medium hover:bg-primary-hover inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
                <span>{loading ? dict.auth.sendingResetLink : dict.auth.sendResetLink}</span>
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-border">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
              <span>{dict.auth.backToLogin}</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
