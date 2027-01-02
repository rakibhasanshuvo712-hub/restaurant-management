"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CalendarPlus,
  Check,
  History,
  KeyRound,
  Lock,
  LogOut,
  Search,
  ShieldCheck,
  Unlock,
  X,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import { BrandMark } from "@/components/brand-mark";
import { HeritageBackdrop } from "@/components/heritage-backdrop";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/i18n";
import {
  ErrorBanner,
  GridSkeleton,
  LanguageToggle,
  Modal,
  ThemeToggle,
} from "@/components/ui-controls";
import { SUBSCRIPTION_PLANS, type PlanKey } from "@/lib/plans";

type RestaurantRow = {
  id: string;
  nameBn: string;
  nameEn: string;
  ownerName: string;
  ownerMobile: string;
  ownerEmail: string | null;
  ownerBanned: boolean;
  plan: PlanKey;
  monthlyPrice: number;
  isLocked: boolean;
  isExpired: boolean;
  daysLeft: number;
  displayStatus: "ACTIVE" | "EXPIRED" | "LOCKED" | "BANNED";
  subscriptionStartsAt: string | null;
  subscriptionEndsAt: string | null;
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

type JoinRow = {
  id: string;
  ownerName: string;
  restaurantName: string;
  mobile: string;
  address: string;
  plan: PlanKey;
  monthlyPrice: number;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  rejectNote: string | null;
  createdAt: string;
};

type PaymentRow = {
  id: string;
  amount: number;
  senderMobile: string;
  transactionId: string;
  plan: PlanKey;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  rejectNote: string | null;
  createdAt: string;
  restaurant: { id: string; nameBn: string; nameEn: string; ownerMobile: string | null };
};

type AuditRow = {
  id: string;
  actorName: string;
  action: string;
  entityType: string;
  createdAt: string;
};

type OverviewData = {
  stats: {
    totalRestaurants: number;
    activeRestaurants: number;
    expiredRestaurants: number;
    pendingJoinRequests: number;
    pendingPaymentRequests: number;
    collectedThisMonth: number;
  };
  restaurants: RestaurantRow[];
  expiredList: RestaurantRow[];
  joinRequests: JoinRow[];
  paymentRequests: PaymentRow[];
  auditLogs: AuditRow[];
};

export function SuperAdminView({ adminName }: { adminName: string }) {
  const router = useRouter();
  const { lang, dict, toast } = useApp();

  const [tab, setTab] = useState<"RESTAURANTS" | "EXPIRED" | "JOINS" | "PAYMENTS" | "AUDIT">(
    "RESTAURANTS"
  );
  const [search, setSearch] = useState("");
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // One-time temp password reveal after accepting a join request
  const [tempCreds, setTempCreds] = useState<{ mobile: string; password: string } | null>(null);
  const [historyTarget, setHistoryTarget] = useState<RestaurantRow | null>(null);
  const [resetTarget, setResetTarget] = useState<RestaurantRow | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/super-admin/overview${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error("LOAD_FAILED");
      const json = await res.json();
      setData(json);
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }, [search, dict.common.networkError]);

  useEffect(() => {
    const t = setTimeout(() => void loadOverview(), 180);
    return () => clearTimeout(t);
  }, [loadOverview]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function restaurantAction(
    id: string,
    payload: Record<string, unknown>
  ) {
    try {
      const res = await fetch(`/api/super-admin/restaurants/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        toast(dict.common.unexpectedError, "error");
        return;
      }
      toast(dict.common.savedSuccess, "success");
      loadOverview();
    } catch {
      toast(dict.common.networkError, "error");
    }
  }

  async function reviewJoin(id: string, action: "ACCEPT" | "REJECT") {
    const note =
      action === "REJECT" ? window.prompt(dict.superAdmin.notePrompt) ?? "" : "";
    try {
      const res = await fetch(`/api/super-admin/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note: note || null }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast(json.error === "MOBILE_EXISTS" ? dict.users.mobileExists : dict.common.unexpectedError, "error");
        return;
      }
      if (action === "ACCEPT" && json.tempPassword) {
        setTempCreds({ mobile: json.ownerMobile, password: json.tempPassword });
      }
      toast(dict.common.savedSuccess, "success");
      loadOverview();
    } catch {
      toast(dict.common.networkError, "error");
    }
  }

  async function reviewPayment(id: string, action: "ACCEPT" | "REJECT") {
    const note =
      action === "REJECT" ? window.prompt(dict.superAdmin.notePrompt) ?? "" : "";
    try {
      const res = await fetch(`/api/super-admin/payments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note: note || null }),
      });
      if (!res.ok) {
        toast(dict.common.unexpectedError, "error");
        return;
      }
      toast(dict.common.savedSuccess, "success");
      loadOverview();
    } catch {
      toast(dict.common.networkError, "error");
    }
  }

  async function submitOwnerReset(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    await restaurantAction(resetTarget.id, {
      action: "RESET_OWNER_PASSWORD",
      newPassword: resetPasswordVal,
    });
    setResetTarget(null);
    setResetPasswordVal("");
  }

  function statusBadge(s: RestaurantRow["displayStatus"]) {
    if (s === "ACTIVE") return "bg-success-soft text-success";
    if (s === "EXPIRED") return "bg-warning-soft text-warning";
    return "bg-danger-soft text-danger";
  }

  const listToRender = tab === "EXPIRED" ? data?.expiredList ?? [] : data?.restaurants ?? [];

  return (
    <div className="min-h-screen bg-bg text-text cream-grid-bg relative flex flex-col">
      <HeritageBackdrop subtle />
      <header className="relative z-10 h-16 border-b border-border bg-surface px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
            <BrandMark className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-semibold leading-tight truncate">
              {dict.superAdmin.title}
            </p>
            <p className="text-xs text-muted truncate">{adminName}</p>
          </div>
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

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {error && <ErrorBanner message={error} onRetry={loadOverview} />}

        {/* KPI Cards */}
        {data && (
          <section className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {[
              { label: dict.superAdmin.statTotal, value: formatNumber(data.stats.totalRestaurants, lang), cls: "border-t-primary" },
              { label: dict.superAdmin.statActive, value: formatNumber(data.stats.activeRestaurants, lang), cls: "border-t-success" },
              { label: dict.superAdmin.statExpired, value: formatNumber(data.stats.expiredRestaurants, lang), cls: "border-t-warning" },
              { label: dict.superAdmin.statPendingJoin, value: formatNumber(data.stats.pendingJoinRequests, lang), cls: "border-t-accent" },
              { label: dict.superAdmin.statPendingPay, value: formatNumber(data.stats.pendingPaymentRequests, lang), cls: "border-t-danger" },
              { label: dict.superAdmin.statCollected, value: formatCurrency(data.stats.collectedThisMonth, lang, "৳"), cls: "border-t-success" },
            ].map((k) => (
              <div key={k.label} className={`ticket-card rounded-xl p-4 border-t-4 ${k.cls}`}>
                <p className="text-xs text-muted">{k.label}</p>
                <p className="font-display text-2xl font-semibold text-text tabular-nums mt-1">
                  {k.value}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* Section Tabs */}
        <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-1">
          {(
            [
              { key: "RESTAURANTS", label: dict.superAdmin.tabRestaurants },
              { key: "EXPIRED", label: `${dict.superAdmin.tabExpired} (${formatNumber(data?.stats.expiredRestaurants ?? 0, lang)})` },
              { key: "JOINS", label: `${dict.superAdmin.tabJoinRequests} (${formatNumber(data?.stats.pendingJoinRequests ?? 0, lang)})` },
              { key: "PAYMENTS", label: `${dict.superAdmin.tabPayments} (${formatNumber(data?.stats.pendingPaymentRequests ?? 0, lang)})` },
              { key: "AUDIT", label: dict.superAdmin.tabAudit },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`h-11 px-4 rounded-lg border text-sm font-medium shrink-0 cursor-pointer transition ${
                tab === t.key
                  ? "bg-primary text-white border-primary"
                  : "bg-surface text-text border-border hover:bg-surface-2"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(tab === "RESTAURANTS" || tab === "EXPIRED") && (
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.superAdmin.searchPlaceholder}
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-surface text-text text-sm"
            />
          </div>
        )}

        {loading && !data ? (
          <GridSkeleton count={3} />
        ) : tab === "RESTAURANTS" || tab === "EXPIRED" ? (
          listToRender.length === 0 ? (
            <div className="ticket-card rounded-xl p-10 text-center text-sm text-muted">
              {tab === "EXPIRED" ? dict.superAdmin.noExpired : dict.superAdmin.noRestaurants}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {listToRender.map((r) => (
                <article key={r.id} className="ticket-card rounded-xl p-5 flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-semibold text-text">
                          {lang === "bn" ? r.nameBn : r.nameEn}
                        </h3>
                        <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${statusBadge(r.displayStatus)}`}>
                          {r.displayStatus}
                        </span>
                      </div>
                      <p className="text-sm text-muted mt-1 tabular-nums">
                        {r.ownerName} · {r.ownerMobile || r.ownerEmail}
                      </p>
                      <p className="text-xs text-muted mt-1 tabular-nums">
                        {lang === "bn"
                          ? SUBSCRIPTION_PLANS[r.plan].nameBn
                          : SUBSCRIPTION_PLANS[r.plan].nameEn}{" "}
                        ({formatCurrency(r.monthlyPrice, lang, "৳")}) ·{" "}
                        {r.subscriptionEndsAt ? formatDate(r.subscriptionEndsAt, lang) : "—"} (
                        {formatNumber(Math.max(0, r.daysLeft), lang)} {dict.billing.daysLeft})
                      </p>
                    </div>

                    <select
                      value={r.plan}
                      onChange={(e) =>
                        restaurantAction(r.id, { action: "CHANGE_PLAN", plan: e.target.value })
                      }
                      aria-label={dict.superAdmin.changePlan}
                      className="h-10 px-3 rounded-lg border border-border bg-bg text-sm text-text w-fit"
                    >
                      {(["BASIC", "STANDARD", "PRO"] as PlanKey[]).map((k) => (
                        <option key={k} value={k}>
                          {lang === "bn" ? SUBSCRIPTION_PLANS[k].nameBn : SUBSCRIPTION_PLANS[k].nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-3 border-t border-border">
                    <button
                      type="button"
                      onClick={() => restaurantAction(r.id, { action: "EXTEND_30" })}
                      className="h-9 px-3 rounded-lg bg-primary text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{dict.superAdmin.extend30}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        restaurantAction(r.id, { action: r.isLocked ? "UNLOCK" : "LOCK" })
                      }
                      className="h-9 px-3 rounded-lg border border-warning/40 text-warning hover:bg-warning-soft text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {r.isLocked ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>{dict.superAdmin.unlock}</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>{dict.superAdmin.lock}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        restaurantAction(r.id, {
                          action: r.ownerBanned ? "UNBAN_OWNER" : "BAN_OWNER",
                        })
                      }
                      className="h-9 px-3 rounded-lg border border-danger/40 text-danger hover:bg-danger-soft text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {r.ownerBanned ? (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>{dict.superAdmin.unbanOwner}</span>
                        </>
                      ) : (
                        <>
                          <Ban className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>{dict.superAdmin.banOwner}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget(r);
                        setResetPasswordVal("");
                      }}
                      className="h-9 px-3 rounded-lg border border-border bg-bg text-text hover:bg-surface-2 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{dict.superAdmin.resetPass}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryTarget(r)}
                      className="h-9 px-3 rounded-lg border border-border bg-bg text-text hover:bg-surface-2 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{dict.superAdmin.paymentHistory}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : tab === "JOINS" ? (
          (data?.joinRequests.length ?? 0) === 0 ? (
            <div className="ticket-card rounded-xl p-10 text-center text-sm text-muted">
              {dict.superAdmin.noJoinRequests}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {data?.joinRequests.map((j) => (
                <article key={j.id} className="ticket-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-semibold text-text">
                        {j.restaurantName}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          j.status === "ACCEPTED"
                            ? "bg-success-soft text-success"
                            : j.status === "REJECTED"
                              ? "bg-danger-soft text-danger"
                              : "bg-warning-soft text-warning"
                        }`}
                      >
                        {j.status}
                      </span>
                    </div>
                    <p className="text-sm text-muted tabular-nums">
                      {j.ownerName} · {j.mobile} · {j.address}
                    </p>
                    <p className="text-xs text-muted mt-0.5 tabular-nums">
                      {j.plan} ({formatCurrency(j.monthlyPrice, lang, "৳")}) ·{" "}
                      {formatDateTime(j.createdAt, lang)}
                    </p>
                    {j.rejectNote && <p className="text-xs text-danger mt-1">{j.rejectNote}</p>}
                  </div>
                  {j.status === "PENDING" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => reviewJoin(j.id, "ACCEPT")}
                        className="h-10 px-4 rounded-lg bg-success text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" strokeWidth={2} />
                        <span>{dict.superAdmin.accept}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewJoin(j.id, "REJECT")}
                        className="h-10 px-4 rounded-lg border border-danger/40 text-danger hover:bg-danger-soft text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-4 h-4" strokeWidth={2} />
                        <span>{dict.superAdmin.reject}</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        ) : tab === "PAYMENTS" ? (
          (data?.paymentRequests.length ?? 0) === 0 ? (
            <div className="ticket-card rounded-xl p-10 text-center text-sm text-muted">
              {dict.superAdmin.noPayments}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {data?.paymentRequests.map((p) => (
                <article key={p.id} className="ticket-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-semibold text-text">
                        {lang === "bn" ? p.restaurant.nameBn : p.restaurant.nameEn}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          p.status === "ACCEPTED"
                            ? "bg-success-soft text-success"
                            : p.status === "REJECTED"
                              ? "bg-danger-soft text-danger"
                              : "bg-warning-soft text-warning"
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <p className="text-sm font-mono font-semibold text-primary mt-0.5">
                      TrxID: {p.transactionId}{" "}
                      <span className="font-sans text-xs text-muted">({p.senderMobile})</span>
                    </p>
                    <p className="text-xs text-muted tabular-nums mt-0.5">
                      {formatCurrency(p.amount, lang, "৳")} · {formatDateTime(p.createdAt, lang)}
                    </p>
                    {p.rejectNote && <p className="text-xs text-danger mt-1">{p.rejectNote}</p>}
                  </div>
                  {p.status === "PENDING" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => reviewPayment(p.id, "ACCEPT")}
                        className="h-10 px-4 rounded-lg bg-success text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" strokeWidth={2} />
                        <span>{dict.superAdmin.accept}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewPayment(p.id, "REJECT")}
                        className="h-10 px-4 rounded-lg border border-danger/40 text-danger hover:bg-danger-soft text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-4 h-4" strokeWidth={2} />
                        <span>{dict.superAdmin.reject}</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        ) : (
          <div className="ticket-card rounded-xl p-5 divide-y divide-border">
            {(data?.auditLogs.length ?? 0) === 0 ? (
              <p className="text-sm text-muted py-6 text-center">{dict.superAdmin.noAudit}</p>
            ) : (
              data?.auditLogs.map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <span className="font-semibold text-text">{a.actorName}</span>{" "}
                    <span className="font-mono text-xs text-primary">{a.action}</span>
                  </div>
                  <span className="text-xs text-muted tabular-nums">
                    {formatDateTime(a.createdAt, lang)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* One-Time Temp Password Modal after accepting a join request */}
      <Modal
        open={Boolean(tempCreds)}
        title={dict.superAdmin.accept}
        onClose={() => setTempCreds(null)}
      >
        {tempCreds && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted">{dict.superAdmin.tempPassNotice}</p>
            <div className="p-4 rounded-xl bg-bg border border-border font-mono text-sm flex flex-col gap-1">
              <p>
                <strong>Mobile:</strong> {tempCreds.mobile}
              </p>
              <p>
                <strong>Temp Password:</strong> {tempCreds.password}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTempCreds(null)}
              className="h-11 rounded-lg bg-primary text-white text-sm font-medium cursor-pointer"
            >
              {dict.common.close}
            </button>
          </div>
        )}
      </Modal>

      {/* Reset Owner Password Modal */}
      <Modal
        open={Boolean(resetTarget)}
        title={dict.superAdmin.resetPass}
        onClose={() => setResetTarget(null)}
      >
        <form onSubmit={submitOwnerReset} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.password.newPassword}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="h-11 px-4 rounded-lg border border-border text-sm cursor-pointer"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium cursor-pointer"
            >
              {dict.common.save}
            </button>
          </div>
        </form>
      </Modal>

      {/* Restaurant Payment History Modal */}
      <Modal
        open={Boolean(historyTarget)}
        title={dict.superAdmin.paymentHistory}
        onClose={() => setHistoryTarget(null)}
      >
        {historyTarget && (
          <div className="flex flex-col divide-y divide-border text-sm">
            {historyTarget.subscriptions.length === 0 ? (
              <p className="text-muted py-4">{dict.billing.noHistory}</p>
            ) : (
              historyTarget.subscriptions.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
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
              ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
