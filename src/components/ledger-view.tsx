"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  History,
  Loader2,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/i18n";
import {
  ConfirmDialog,
  ErrorBanner,
  GridSkeleton,
  Modal,
} from "@/components/ui-controls";

type LedgerRange = "today" | "week" | "month";

type LedgerRow = {
  id: string;
  type: "SALE" | "EXPENSE";
  date: string;
  note: string | null;
  amount: number;
  isManual: boolean;
  createdByName: string;
};

type SeriesPoint = {
  date: string;
  sales: number;
  expenses: number;
};

type HistoryRow = {
  id: string;
  actorName: string;
  action: string;
  details: {
    type?: string;
    amount?: number;
    oldAmount?: number;
    newAmount?: number;
    date?: string;
    note?: string | null;
  } | null;
  createdAt: string;
};

function todayInputValue(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function LedgerView({ currencySymbol }: { currencySymbol: string }) {
  const { lang, dict, toast } = useApp();

  const [range, setRange] = useState<LedgerRange>("today");
  const [activeSection, setActiveSection] = useState<"LEDGER" | "HISTORY">("LEDGER");
  const [mobileTab, setMobileTab] = useState<"EXPENSE" | "SALE">("EXPENSE");

  const [entries, setEntries] = useState<LedgerRow[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [totalSales, setTotalSales] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [profit, setProfit] = useState(0);
  const [series, setSeries] = useState<SeriesPoint[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick add Expense form
  const [expDate, setExpDate] = useState(todayInputValue);
  const [expNote, setExpNote] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expSaving, setExpSaving] = useState(false);

  // Quick add Sale form
  const [saleDate, setSaleDate] = useState(todayInputValue);
  const [saleNote, setSaleNote] = useState("");
  const [saleAmount, setSaleAmount] = useState("");
  const [saleSaving, setSaleSaving] = useState(false);

  // Edit modal
  const [editTarget, setEditTarget] = useState<LedgerRow | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<LedgerRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/ledger?range=${range}`, { cache: "no-store" });
      if (!res.ok) throw new Error("LOAD_FAILED");
      const data = await res.json();
      setEntries(data.entries ?? []);
      setHistory(data.history ?? []);
      setTotalSales(data.summary?.totalSales ?? 0);
      setTotalExpenses(data.summary?.totalExpenses ?? 0);
      setProfit(data.summary?.profit ?? 0);
      setSeries(data.summary?.series ?? []);
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }, [range, dict.common.networkError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadLedger();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadLedger]);

  async function addEntry(type: "EXPENSE" | "SALE", e: React.FormEvent) {
    e.preventDefault();
    const amountRaw = type === "EXPENSE" ? expAmount : saleAmount;
    const amountNum = Number(amountRaw);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      toast(dict.ledger.invalidAmount, "error");
      return;
    }

    if (type === "EXPENSE") setExpSaving(true);
    else setSaleSaving(true);

    try {
      const res = await fetch("/api/ledger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          date: type === "EXPENSE" ? expDate : saleDate,
          note: (type === "EXPENSE" ? expNote : saleNote) || null,
          amount: amountNum,
        }),
      });
      if (!res.ok) {
        toast(dict.common.unexpectedError, "error");
        return;
      }
      if (type === "EXPENSE") {
        setExpNote("");
        setExpAmount("");
      } else {
        setSaleNote("");
        setSaleAmount("");
      }
      toast(dict.common.savedSuccess, "success");
      loadLedger();
    } catch {
      toast(dict.common.networkError, "error");
    } finally {
      if (type === "EXPENSE") setExpSaving(false);
      else setSaleSaving(false);
    }
  }

  function openEdit(row: LedgerRow) {
    setEditTarget(row);
    setEditDate(row.date);
    setEditNote(row.note ?? "");
    setEditAmount(String(row.amount));
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    const amountNum = Number(editAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      toast(dict.ledger.invalidAmount, "error");
      return;
    }
    setEditSaving(true);
    try {
      const res = await fetch(`/api/ledger/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: editDate,
          note: editNote || null,
          amount: amountNum,
        }),
      });
      if (!res.ok) {
        toast(dict.common.unexpectedError, "error");
        return;
      }
      setEditTarget(null);
      toast(dict.common.savedSuccess, "success");
      loadLedger();
    } catch {
      toast(dict.common.networkError, "error");
    } finally {
      setEditSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/ledger/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast(dict.common.unexpectedError, "error");
        return;
      }
      setDeleteTarget(null);
      toast(dict.common.deletedSuccess, "success");
      loadLedger();
    } finally {
      setDeleting(false);
    }
  }

  function exportCsv() {
    const header = ["Date", "Type", "Item/Reason", "Amount", "Added By"];
    const rows = entries.map((e) => [
      e.date,
      e.type,
      `"${(e.note ?? "").replace(/"/g, '""')}"`,
      e.amount.toFixed(2),
      `"${e.createdByName.replace(/"/g, '""')}"`,
    ]);
    // UTF-8 BOM ensures Bengali characters display properly in Excel
    const csv = "\uFEFF" + [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ledger-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function actionMeta(action: string) {
    if (action === "LEDGER_SALE_ADDED")
      return { label: dict.ledger.actionSaleAdded, cls: "bg-success-soft text-success" };
    if (action === "LEDGER_EXPENSE_ADDED")
      return { label: dict.ledger.actionExpenseAdded, cls: "bg-danger-soft text-danger" };
    if (action === "LEDGER_UPDATED")
      return { label: dict.ledger.actionUpdated, cls: "bg-warning-soft text-warning" };
    return { label: dict.ledger.actionDeleted, cls: "bg-danger-soft text-danger" };
  }

  const expensesList = entries.filter((e) => e.type === "EXPENSE");
  const salesList = entries.filter((e) => e.type === "SALE");
  const maxChartVal = Math.max(
    1,
    ...series.map((p) => Math.max(p.sales, p.expenses))
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Range Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-text">{dict.ledger.title}</h1>
          <p className="text-sm text-muted mt-1">{dict.ledger.subtitle}</p>
        </div>
        <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 shrink-0">
          {(
            [
              { key: "today", label: dict.ledger.rangeToday },
              { key: "week", label: dict.ledger.rangeWeek },
              { key: "month", label: dict.ledger.rangeMonth },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRange(tab.key)}
              className={`h-11 px-4 rounded-lg border text-sm font-medium transition cursor-pointer shrink-0 ${
                range === tab.key
                  ? "bg-primary text-white border-primary"
                  : "bg-surface text-text border-border hover:bg-surface-2"
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={exportCsv}
            disabled={entries.length === 0}
            className="h-11 px-3.5 rounded-lg border border-border bg-surface text-text text-sm font-medium hover:bg-surface-2 inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-primary" strokeWidth={1.75} />
            <span className="hidden sm:inline">{dict.ledger.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Same-section tabs: Ledger vs History & Log */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveSection("LEDGER")}
          className={`h-11 px-4 rounded-lg text-sm font-medium inline-flex items-center gap-2 border transition cursor-pointer ${
            activeSection === "LEDGER"
              ? "bg-accent text-white border-accent"
              : "bg-surface text-text border-border hover:bg-surface-2"
          }`}
        >
          <NotebookPen className="w-4 h-4" strokeWidth={1.75} />
          <span>{dict.ledger.tabLedger}</span>
          <span className="tabular-nums text-xs opacity-90">
            ({formatNumber(entries.length, lang)})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection("HISTORY")}
          className={`h-11 px-4 rounded-lg text-sm font-medium inline-flex items-center gap-2 border transition cursor-pointer ${
            activeSection === "HISTORY"
              ? "bg-accent text-white border-accent"
              : "bg-surface text-text border-border hover:bg-surface-2"
          }`}
        >
          <History className="w-4 h-4" strokeWidth={1.75} />
          <span>{dict.ledger.tabHistory}</span>
          <span className="tabular-nums text-xs opacity-90">
            ({formatNumber(history.length, lang)})
          </span>
        </button>
      </div>

      {/* Profit / Loss Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="ticket-card ticket-enter rounded-xl p-5 border-t-4 border-t-success">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>{dict.ledger.sales}</span>
            <ArrowUpRight className="w-4 h-4 text-success" strokeWidth={2} />
          </div>
          <p className="font-display text-3xl font-semibold text-success tabular-nums mt-2">
            {formatCurrency(totalSales, lang, currencySymbol)}
          </p>
        </div>

        <div className="ticket-card ticket-enter rounded-xl p-5 border-t-4 border-t-danger" style={{ animationDelay: "50ms" }}>
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>{dict.ledger.expenses}</span>
            <ArrowDownRight className="w-4 h-4 text-danger" strokeWidth={2} />
          </div>
          <p className="font-display text-3xl font-semibold text-danger tabular-nums mt-2">
            {formatCurrency(totalExpenses, lang, currencySymbol)}
          </p>
        </div>

        <div
          className={`ticket-card ticket-enter rounded-xl p-5 border-t-4 ${
            profit > 0
              ? "border-t-primary"
              : profit < 0
                ? "border-t-danger"
                : "border-t-border-strong"
          }`}
          style={{ animationDelay: "100ms" }}
        >
          <p className="text-xs font-medium text-muted">
            {dict.ledger.formulaLabel}{" "}
            {profit > 0
              ? dict.ledger.profit
              : profit < 0
                ? dict.ledger.loss
                : dict.ledger.breakEven}
          </p>
          <p
            className={`font-display text-3xl font-semibold tabular-nums mt-2 ${
              profit > 0 ? "text-primary" : profit < 0 ? "text-danger" : "text-text"
            }`}
          >
            {formatCurrency(Math.abs(profit), lang, currencySymbol)}
          </p>
        </div>
      </section>

      {error && <ErrorBanner message={error} onRetry={loadLedger} />}

      {activeSection === "HISTORY" ? (
        <section className="ticket-card ticket-enter rounded-xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-display text-xl font-semibold text-text">
              {dict.ledger.historyTitle}
            </h2>
            <span className="text-xs text-muted tabular-nums">
              {dict.ledger.totalEntries}: {formatNumber(history.length, lang)}
            </span>
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-muted py-8 text-center">{dict.ledger.historyEmpty}</p>
          ) : (
            <div className="flex flex-col divide-y divide-border">
              {history.map((h) => {
                const meta = actionMeta(h.action);
                const d = h.details;
                return (
                  <div
                    key={h.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${meta.cls}`}>
                          {meta.label}
                        </span>
                        <span className="text-sm font-medium text-text">{h.actorName}</span>
                        {d?.note && (
                          <span className="text-xs text-muted truncate">— {d.note}</span>
                        )}
                      </div>
                      <p className="text-xs text-muted tabular-nums mt-1">
                        {formatDateTime(h.createdAt, lang)}
                        {d?.date ? ` · ${formatDate(d.date, lang)}` : ""}
                      </p>
                    </div>
                    <div className="text-sm font-semibold tabular-nums shrink-0">
                      {d?.oldAmount !== undefined && d?.newAmount !== undefined ? (
                        <span className="text-warning">
                          {formatCurrency(d.oldAmount, lang, currencySymbol)} →{" "}
                          {formatCurrency(d.newAmount, lang, currencySymbol)}
                        </span>
                      ) : d?.amount !== undefined ? (
                        <span
                          className={
                            h.action === "LEDGER_SALE_ADDED"
                              ? "text-success"
                              : "text-danger"
                          }
                        >
                          {formatCurrency(d.amount, lang, currencySymbol)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Mobile Tab Switcher */}
          <div className="grid grid-cols-2 gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("EXPENSE")}
          className={`h-11 rounded-lg border text-sm font-semibold cursor-pointer ${
            mobileTab === "EXPENSE"
              ? "bg-danger text-white border-danger"
              : "bg-surface text-text border-border"
          }`}
        >
          {dict.ledger.expensesTitle}
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("SALE")}
          className={`h-11 rounded-lg border text-sm font-semibold cursor-pointer ${
            mobileTab === "SALE"
              ? "bg-success text-white border-success"
              : "bg-surface text-text border-border"
          }`}
        >
          {dict.ledger.salesTitle}
        </button>
      </div>

      {/* Side-by-Side Two Columns (Desktop) / Tabbed (Mobile) */}
      {loading ? (
        <GridSkeleton count={2} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Expenses Column */}
          <section
            className={`ticket-card rounded-xl p-5 flex flex-col gap-4 border-t-4 border-t-danger ${
              mobileTab === "EXPENSE" ? "flex" : "hidden lg:flex"
            }`}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-display text-xl font-semibold text-text">
                {dict.ledger.expensesTitle}
              </h2>
              <span className="font-display text-lg font-bold text-danger tabular-nums">
                {formatCurrency(totalExpenses, lang, currencySymbol)}
              </span>
            </div>

            <form onSubmit={(e) => addEntry("EXPENSE", e)} className="flex flex-col gap-3 bg-surface-2/60 p-3.5 rounded-xl border border-border">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">
                    {dict.ledger.date}
                  </label>
                  <input
                    type="date"
                    required
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full h-11 px-2.5 rounded-lg border border-border bg-surface text-text text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">
                    {dict.ledger.amount} ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 px-3 rounded-lg border border-border bg-surface text-text text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={expNote}
                  onChange={(e) => setExpNote(e.target.value)}
                  placeholder={dict.ledger.notePlaceholderExpense}
                  className="flex-1 h-11 px-3 rounded-lg border border-border bg-surface text-text text-sm"
                />
                <button
                  type="submit"
                  disabled={expSaving}
                  className="h-11 px-4 rounded-lg bg-danger text-white text-sm font-medium hover:opacity-90 inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {expSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Plus className="w-4 h-4" strokeWidth={2} />
                  )}
                  <span>{dict.ledger.addExpense}</span>
                </button>
              </div>
            </form>

            {expensesList.length === 0 ? (
              <p className="text-sm text-muted py-6 text-center">{dict.ledger.emptyExpenses}</p>
            ) : (
              <div className="flex flex-col divide-y divide-border">
                {expensesList.map((row) => (
                  <div key={row.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text truncate">
                        {row.note || dict.ledger.expensesTitle}
                      </p>
                      <p className="text-xs text-muted tabular-nums">
                        {formatDate(row.date, lang)} · {dict.ledger.addedBy}: {row.createdByName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold text-danger tabular-nums text-sm">
                        {formatCurrency(row.amount, lang, currencySymbol)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        aria-label={dict.common.edit}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-border bg-bg text-muted hover:text-text cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        aria-label={dict.common.delete}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-border bg-bg text-danger hover:bg-danger-soft cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Sales Column */}
          <section
            className={`ticket-card rounded-xl p-5 flex flex-col gap-4 border-t-4 border-t-success ${
              mobileTab === "SALE" ? "flex" : "hidden lg:flex"
            }`}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-display text-xl font-semibold text-text">
                {dict.ledger.salesTitle}
              </h2>
              <span className="font-display text-lg font-bold text-success tabular-nums">
                {formatCurrency(totalSales, lang, currencySymbol)}
              </span>
            </div>

            <form onSubmit={(e) => addEntry("SALE", e)} className="flex flex-col gap-3 bg-surface-2/60 p-3.5 rounded-xl border border-border">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">
                    {dict.ledger.date}
                  </label>
                  <input
                    type="date"
                    required
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="w-full h-11 px-2.5 rounded-lg border border-border bg-surface text-text text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">
                    {dict.ledger.amount} ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={saleAmount}
                    onChange={(e) => setSaleAmount(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 px-3 rounded-lg border border-border bg-surface text-text text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={saleNote}
                  onChange={(e) => setSaleNote(e.target.value)}
                  placeholder={dict.ledger.notePlaceholderSale}
                  className="flex-1 h-11 px-3 rounded-lg border border-border bg-surface text-text text-sm"
                />
                <button
                  type="submit"
                  disabled={saleSaving}
                  className="h-11 px-4 rounded-lg bg-success text-white text-sm font-medium hover:opacity-90 inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {saleSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Plus className="w-4 h-4" strokeWidth={2} />
                  )}
                  <span>{dict.ledger.addSale}</span>
                </button>
              </div>
            </form>

            {salesList.length === 0 ? (
              <p className="text-sm text-muted py-6 text-center">{dict.ledger.emptySales}</p>
            ) : (
              <div className="flex flex-col divide-y divide-border">
                {salesList.map((row) => (
                  <div key={row.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-text truncate">
                          {row.note || dict.ledger.salesTitle}
                        </p>
                        {row.isManual && (
                          <span className="px-1.5 py-0.5 rounded bg-accent-soft text-accent text-[10px] font-semibold shrink-0">
                            {dict.ledger.manualBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted tabular-nums">
                        {formatDate(row.date, lang)} · {dict.ledger.addedBy}: {row.createdByName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold text-success tabular-nums text-sm">
                        {formatCurrency(row.amount, lang, currencySymbol)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        aria-label={dict.common.edit}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-border bg-bg text-muted hover:text-text cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        aria-label={dict.common.delete}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-border bg-bg text-danger hover:bg-danger-soft cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Clean Pure-SVG Bar Chart for Week / Month */}
      {range !== "today" && series.length > 0 && (
        <section className="ticket-card rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-lg font-semibold text-text">
              {dict.ledger.chartTitle}
            </h2>
            <div className="flex items-center gap-4 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-success inline-block" />
                {dict.ledger.sales}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-danger inline-block" />
                {dict.ledger.expenses}
              </span>
            </div>
          </div>
          <div className="overflow-x-auto no-scrollbar">
            <div className="flex items-end gap-4 h-44 min-w-[280px] pt-4 border-b border-border px-2">
              {series.map((pt) => {
                const sH = Math.max(2, Math.round((pt.sales / maxChartVal) * 140));
                const eH = Math.max(2, Math.round((pt.expenses / maxChartVal) * 140));
                return (
                  <div key={pt.date} className="flex-1 min-w-[44px] flex flex-col items-center gap-1.5">
                    <div className="flex items-end gap-1 h-[144px]">
                      <div
                        title={`${dict.ledger.sales}: ${formatCurrency(pt.sales, lang, currencySymbol)}`}
                        className="w-4 rounded-t bg-success transition-all"
                        style={{ height: `${pt.sales > 0 ? sH : 0}px` }}
                      />
                      <div
                        title={`${dict.ledger.expenses}: ${formatCurrency(pt.expenses, lang, currencySymbol)}`}
                        className="w-4 rounded-t bg-danger transition-all"
                        style={{ height: `${pt.expenses > 0 ? eH : 0}px` }}
                      />
                    </div>
                    <span className="text-[11px] text-muted tabular-nums whitespace-nowrap">
                      {formatDate(pt.date, lang)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
        </>
      )}

      {/* Edit Entry Modal */}
      <Modal
        open={Boolean(editTarget)}
        title={dict.ledger.editTitle}
        onClose={() => setEditTarget(null)}
      >
        <form onSubmit={saveEdit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-text mb-1">
                {dict.ledger.date}
              </label>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">
                {dict.ledger.amount} ({currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.ledger.note}
            </label>
            <input
              type="text"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="h-11 px-4 rounded-lg border border-border text-sm font-medium cursor-pointer"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {editSaving && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
              <span>{dict.common.save}</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={dict.ledger.deleteTitle}
        body={dict.ledger.deleteBody}
        confirmLabel={deleting ? dict.common.deleting : dict.common.delete}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
