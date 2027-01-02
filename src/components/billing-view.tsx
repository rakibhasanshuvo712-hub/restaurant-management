"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  LogOut,
  Phone,
  Smartphone,
} from "lucide-react";
import type { Role } from "@prisma/client";
import { useApp } from "@/components/app-providers";
import { BrandMark } from "@/components/brand-mark";
import { HeritageBackdrop } from "@/components/heritage-backdrop";
import { formatCurrency, formatDate, formatNumber } from "@/lib/i18n";
import { ErrorBanner, LanguageToggle, ThemeToggle } from "@/components/ui-controls";
import { BKASH_PAYMENT_NUMBER, SUPPORT_PHONE_NUMBER } from "@/lib/plans";

type BillingData = {
  bkashNumber: string;
  restaurant: {
    nameBn: string;
    nameEn: string;
    plan: string;
    monthlyPrice: number;
    status: string;
    isLocked: boolean;
    lockedReason: string | null;
    isExpired: boolean;
    daysLeft: number;
    subscriptionEndsAt: string | null;
  };
  paymentRequests: {
    id: string;
    amount: number;
    senderMobile: string;
    transactionId: string;
    status: "PENDING" | "ACCEPTED" | "REJECTED";
    rejectNote: string | null;
    createdAt: string;
  }[];
  subscriptions: {
    id: string;
    monthlyPrice: number;
    paymentMethod: string;
    transactionId: string | null;
    startsAt: string;
    endsAt: string;
    createdAt: string;
  }[];
};

export function BillingView({ role }: { role: Role }) {
  const router = useRouter();
  const { lang, dict, toast } = useApp();
  const isOwner = role === "ADMIN";

  const [data, setData] = useState<BillingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [senderMobile, setSenderMobile] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing", { cache: "no-store" });
      if (!res.ok) throw new Error("LOAD_FAILED");
      const json = await res.json();
      setData(json);
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }, [dict.common.networkError]);

  useEffect(() => {
    const t = setTimeout(() => void loadBilling(), 0);
    return () => clearTimeout(t);
  }, [loadBilling]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderMobile, transactionId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (json.error === "DUPLICATE_TRX_ID") toast(dict.billing.duplicateTrx, "error");
        else toast(dict.common.unexpectedError, "error");
        return;
      }
      setSenderMobile("");
      setTransactionId("");
      toast(dict.billing.submittedSuccess, "success");
      loadBilling();
    } catch {
      toast(dict.common.networkError, "error");
    } finally {
      setSubmitting(false);
    }
  }

  const r = data?.restaurant;
  const blocked = Boolean(r?.isLocked || r?.isExpired || r?.status === "BANNED");

  return (
    <div className="min-h-screen bg-bg text-text cream-grid-bg relative flex flex-col">
      <HeritageBackdrop subtle />
      <header className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
            <BrandMark className="w-5 h-5" />
          </div>
          <span className="font-display text-lg font-semibold truncate">
            {r ? (lang === "bn" ? r.nameBn : r.nameEn) : dict.appName}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <LanguageToggle />
          <ThemeToggle />
          <button
            type="button"
            onClick={handleLogout}
            className="h-11 px-3 rounded-lg border border-border bg-surface text-text text-sm font-medium hover:bg-danger-soft hover:text-danger inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">{dict.nav.logout}</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-4 py-6 flex flex-col gap-6">
        {!blocked && (
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline w-fit"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
            <span>{dict.common.back}</span>
          </Link>
        )}

        {error && <ErrorBanner message={error} onRetry={loadBilling} />}

        {loading || !r ? (
          <div className="h-64 rounded-2xl border border-border bg-surface-2 animate-pulse" />
        ) : (
          <>
            {/* Status Banner */}
            <div
              className={`ticket-frame rounded-2xl p-6 sm:p-8 flex flex-col gap-3 ${
                blocked
                  ? "border-t-4 border-t-danger"
                  : "border-t-4 border-t-success"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                      blocked ? "bg-danger-soft text-danger" : "bg-success-soft text-success"
                    }`}
                  >
                    {r.isLocked ? (
                      <Lock className="w-5 h-5" strokeWidth={1.75} />
                    ) : r.isExpired ? (
                      <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
                    ) : (
                      <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
                    )}
                  </div>
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-text">
                      {r.isLocked
                        ? dict.billing.lockedTitle
                        : r.isExpired
                          ? dict.billing.expiredTitle
                          : dict.billing.activeTitle}
                    </h1>
                    <p className="text-sm text-muted mt-1">{dict.billing.dataSafeNote}</p>
                    {r.lockedReason && (
                      <p className="text-sm font-medium text-danger mt-1">{r.lockedReason}</p>
                    )}
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-md text-xs font-semibold shrink-0 ${
                    blocked ? "bg-danger-soft text-danger" : "bg-success-soft text-success"
                  }`}
                >
                  {r.isLocked
                    ? dict.billing.lockedBadge
                    : r.isExpired
                      ? dict.billing.expiredBadge
                      : `${formatNumber(Math.max(0, r.daysLeft), lang)} ${dict.billing.daysLeft}`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 mt-2 border-t border-border">
                <div className="p-3.5 rounded-xl bg-bg border border-border">
                  <p className="text-xs text-muted">{dict.billing.monthlyAmount}</p>
                  <p className="font-display text-2xl font-bold text-accent tabular-nums mt-0.5">
                    {formatCurrency(r.monthlyPrice, lang, "৳")}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-bg border border-border">
                  <p className="text-xs text-muted">{dict.billing.bkashNumberLabel}</p>
                  <p className="font-display text-xl font-bold text-primary tabular-nums mt-1 inline-flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4" strokeWidth={1.75} />
                    <span>{data.bkashNumber || BKASH_PAYMENT_NUMBER}</span>
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-bg border border-border">
                  <p className="text-xs text-muted">{dict.billing.callSupport}</p>
                  <a
                    href={`tel:${SUPPORT_PHONE_NUMBER.replace(/[^\d]/g, "")}`}
                    className="font-display text-xl font-bold text-text tabular-nums mt-1 inline-flex items-center gap-1.5 hover:text-primary"
                  >
                    <Phone className="w-4 h-4 text-primary" strokeWidth={1.75} />
                    <span>{SUPPORT_PHONE_NUMBER}</span>
                  </a>
                </div>
              </div>
              {r.subscriptionEndsAt && (
                <p className="text-xs text-muted tabular-nums">
                  {dict.billing.expiryDate}: {formatDate(r.subscriptionEndsAt, lang)}
                </p>
              )}
            </div>

            {/* bKash Payment Submission Form (Owner Only) */}
            {isOwner ? (
              <div className="ticket-card rounded-2xl p-6 flex flex-col gap-4">
                <h2 className="font-display text-xl font-semibold text-text">
                  {dict.billing.title}
                </h2>
                <p className="text-xs text-muted bg-warning-soft border border-warning/30 text-warning rounded-lg p-3">
                  {dict.billing.pendingNote}
                </p>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">
                      {dict.billing.senderMobileLabel}
                    </label>
                    <input
                      type="tel"
                      required
                      value={senderMobile}
                      onChange={(e) => setSenderMobile(e.target.value)}
                      placeholder={dict.billing.senderPlaceholder}
                      className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">
                      {dict.billing.trxLabel}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={5}
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                      placeholder={dict.billing.trxPlaceholder}
                      className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text font-mono uppercase"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-12 rounded-lg bg-primary text-white text-base font-medium hover:bg-primary-hover inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
                      <span>{submitting ? dict.billing.submitting : dict.billing.submitPayment}</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="ticket-card rounded-2xl p-6 text-sm text-muted text-center">
                {dict.billing.staffWaitNote}
              </div>
            )}

            {/* Payment Requests Status */}
            {data.paymentRequests.length > 0 && (
              <div className="ticket-card rounded-2xl p-6">
                <h2 className="font-display text-lg font-semibold text-text mb-3">
                  {dict.billing.requestsTitle}
                </h2>
                <div className="flex flex-col divide-y divide-border">
                  {data.paymentRequests.map((p) => (
                    <div
                      key={p.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                    >
                      <div>
                        <p className="font-mono font-semibold text-text">
                          {p.transactionId}{" "}
                          <span className="font-sans text-xs text-muted">({p.senderMobile})</span>
                        </p>
                        <p className="text-xs text-muted tabular-nums">
                          {formatDate(p.createdAt, lang)} · {formatCurrency(p.amount, lang, "৳")}
                        </p>
                        {p.rejectNote && (
                          <p className="text-xs text-danger mt-0.5">{p.rejectNote}</p>
                        )}
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold w-fit ${
                          p.status === "ACCEPTED"
                            ? "bg-success-soft text-success"
                            : p.status === "REJECTED"
                              ? "bg-danger-soft text-danger"
                              : "bg-warning-soft text-warning"
                        }`}
                      >
                        {p.status === "ACCEPTED"
                          ? dict.billing.statusAccepted
                          : p.status === "REJECTED"
                            ? dict.billing.statusRejected
                            : dict.billing.statusPending}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Accepted Payment History */}
            <div className="ticket-card rounded-2xl p-6">
              <h2 className="font-display text-lg font-semibold text-text mb-3">
                {dict.billing.historyTitle}
              </h2>
              {data.subscriptions.length === 0 ? (
                <p className="text-sm text-muted">{dict.billing.noHistory}</p>
              ) : (
                <div className="flex flex-col divide-y divide-border text-sm">
                  {data.subscriptions.map((s) => (
                    <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-text">
                          {s.paymentMethod}
                          {s.transactionId ? ` · ${s.transactionId}` : ""}
                        </p>
                        <p className="text-xs text-muted tabular-nums">
                          {formatDate(s.startsAt, lang)} → {formatDate(s.endsAt, lang)}
                        </p>
                      </div>
                      <span className="font-semibold text-success tabular-nums">
                        {formatCurrency(s.monthlyPrice, lang, "৳")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
