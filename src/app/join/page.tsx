"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { useApp } from "@/components/app-providers";
import { BrandMark } from "@/components/brand-mark";
import { HeritageBackdrop } from "@/components/heritage-backdrop";
import { LanguageToggle, ThemeToggle } from "@/components/ui-controls";
import { formatCurrency } from "@/lib/i18n";
import { SUBSCRIPTION_PLANS, type PlanKey } from "@/lib/plans";

export default function JoinPage() {
  const { lang, dict } = useApp();
  const [ownerName, setOwnerName] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");
  const [plan, setPlan] = useState<PlanKey>("STANDARD");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerName, restaurantName, mobile, address, plan }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === "RATE_LIMITED") setError(dict.auth.rateLimited);
        else setError(dict.common.unexpectedError);
        return;
      }
      setSubmitted(true);
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg text-text cream-grid-bg relative flex flex-col">
      <HeritageBackdrop />
      <header className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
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

      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 py-8">
        <div className="ticket-frame rounded-2xl p-6 sm:p-8 bg-surface">
          <h1 className="font-display text-3xl font-semibold text-text mb-1.5">
            {dict.join.title}
          </h1>
          <p className="text-sm text-muted mb-6">{dict.join.subtitle}</p>

          {submitted ? (
            <div className="flex flex-col gap-5">
              <div className="p-5 rounded-xl border border-success/35 bg-success-soft text-success flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  <p className="font-semibold text-base">{dict.join.successTitle}</p>
                  <p className="text-sm mt-1 opacity-95">{dict.join.successBody}</p>
                </div>
              </div>
              <Link
                href="/login"
                className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center justify-center gap-2 w-fit"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
                <span>{dict.auth.backToLogin}</span>
              </Link>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    {dict.join.ownerName}
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    {dict.join.restaurantName}
                  </label>
                  <input
                    type="text"
                    required
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value)}
                    className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    {dict.join.mobile}
                  </label>
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    {dict.join.address}
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text"
                  />
                </div>
              </div>

              <div>
                <p className="block text-sm font-medium text-text mb-2">
                  {dict.join.choosePlan}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(["BASIC", "STANDARD", "PRO"] as PlanKey[]).map((key) => {
                    const p = SUBSCRIPTION_PLANS[key];
                    const selected = plan === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPlan(key)}
                        className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? "border-primary bg-primary-soft"
                            : "border-border bg-bg hover:bg-surface-2"
                        }`}
                      >
                        <p className="font-display text-base font-semibold text-text">
                          {lang === "bn" ? p.nameBn : p.nameEn}
                        </p>
                        <p className="font-display text-xl font-bold text-accent tabular-nums mt-1">
                          {formatCurrency(p.price, lang, "৳")}
                          <span className="text-xs font-normal text-muted"> {dict.join.perMonth}</span>
                        </p>
                        <p className="text-xs text-muted mt-1">
                          {lang === "bn" ? p.descBn : p.descEn}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full h-12 rounded-lg bg-primary text-white text-base font-medium hover:bg-primary-hover inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
                <span>{loading ? dict.join.submitting : dict.join.submit}</span>
              </button>

              <div className="pt-3 border-t border-border">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                >
                  <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
                  <span>{dict.auth.backToLogin}</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
