"use client";

import React from "react";
import Link from "next/link";
import {
  Armchair,
  ArrowRight,
  NotebookPen,
  Settings,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { useApp } from "@/components/app-providers";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/i18n";

type DashboardStats = {
  totalTables: number;
  freeTables: number;
  occupiedTables: number;
  billPendingTables: number;
  totalMenuItems: number;
  availableItems: number;
  soldOutItems: number;
  totalUsers: number | null;
  recentLogs: {
    id: string;
    actorName: string;
    action: string;
    createdAt: string;
  }[];
  adminChart: {
    sales7d: number;
    expenses7d: number;
    profit7d: number;
    series: { date: string; sales: number; expenses: number }[];
  } | null;
};

export function DashboardView({
  user,
  stats,
}: {
  user: SessionUser;
  stats: DashboardStats;
}) {
  const { lang, dict } = useApp();
  const isStaff = user.role === "STAFF";
  const canManageUsers = user.role === "ADMIN" || user.role === "MANAGER";

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent mb-1">
            {dict.roles[user.role]}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-text leading-tight">
            {dict.dashboard.welcome}, {user.name}
          </h1>
          <p className="text-sm text-muted mt-1">
            {isStaff ? dict.dashboard.staffNotice : dict.dashboard.title}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/tables"
            className="h-11 px-4 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 transition"
          >
            <Armchair className="w-4 h-4" strokeWidth={1.75} />
            <span>{dict.dashboard.goToTables}</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid — crisp hairline ticket metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ticket-card ticket-enter ticket-hover rounded-xl p-5 border-t-4 border-t-primary" style={{ animationDelay: "0ms" }}>
          <p className="text-xs font-medium text-muted">{dict.dashboard.totalTables}</p>
          <p className="font-display text-3xl font-semibold text-text tabular-nums mt-2">
            {formatNumber(stats.totalTables, lang)}
          </p>
          <p className="text-xs text-success mt-2 tabular-nums">
            {dict.dashboard.freeTables}: {formatNumber(stats.freeTables, lang)}
          </p>
        </div>

        <div className="ticket-card ticket-enter ticket-hover rounded-xl p-5 border-t-4 border-t-danger" style={{ animationDelay: "60ms" }}>
          <p className="text-xs font-medium text-muted">{dict.dashboard.occupiedTables}</p>
          <p className="font-display text-3xl font-semibold text-danger tabular-nums mt-2">
            {formatNumber(stats.occupiedTables, lang)}
          </p>
          <p className="text-xs text-warning mt-2 tabular-nums">
            {dict.dashboard.billPendingTables}: {formatNumber(stats.billPendingTables, lang)}
          </p>
        </div>

        <div className="ticket-card ticket-enter ticket-hover rounded-xl p-5 border-t-4 border-t-accent" style={{ animationDelay: "120ms" }}>
          <p className="text-xs font-medium text-muted">{dict.dashboard.totalMenuItems}</p>
          <p className="font-display text-3xl font-semibold text-text tabular-nums mt-2">
            {formatNumber(stats.totalMenuItems, lang)}
          </p>
          <p className="text-xs text-muted mt-2 tabular-nums">
            {dict.dashboard.availableItems}: {formatNumber(stats.availableItems, lang)} ·{" "}
            {dict.dashboard.soldOutItems}: {formatNumber(stats.soldOutItems, lang)}
          </p>
        </div>

        {canManageUsers && stats.totalUsers !== null && (
          <div className="ticket-card ticket-enter ticket-hover rounded-xl p-5 border-t-4 border-t-secondary" style={{ animationDelay: "180ms" }}>
            <p className="text-xs font-medium text-muted">{dict.dashboard.totalUsers}</p>
            <p className="font-display text-3xl font-semibold text-text tabular-nums mt-2">
              {formatNumber(stats.totalUsers, lang)}
            </p>
            <Link
              href="/users"
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 mt-2"
            >
              <span>{dict.dashboard.goToUsers}</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <section>
        <h2 className="font-display text-xl font-semibold text-text mb-4">
          {dict.dashboard.quickActions}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link
            href="/tables"
            className="ticket-card rounded-xl p-4 flex items-center justify-between hover:border-primary/60 transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                <Armchair className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <span className="text-sm font-semibold">{dict.dashboard.goToTables}</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted" strokeWidth={1.75} />
          </Link>

          <Link
            href="/menu"
            className="ticket-card rounded-xl p-4 flex items-center justify-between hover:border-accent/60 transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <span className="text-sm font-semibold">{dict.dashboard.goToMenu}</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted" strokeWidth={1.75} />
          </Link>

          {canManageUsers && (
            <Link
              href="/ledger"
              className="ticket-card rounded-xl p-4 flex items-center justify-between hover:border-primary/60 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success-soft text-success flex items-center justify-center">
                  <NotebookPen className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <span className="text-sm font-semibold">{dict.dashboard.goToLedger}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-muted" strokeWidth={1.75} />
            </Link>
          )}

          {canManageUsers && (
            <Link
              href="/users"
              className="ticket-card rounded-xl p-4 flex items-center justify-between hover:border-primary/60 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                  <Users className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <span className="text-sm font-semibold">{dict.dashboard.goToUsers}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-muted" strokeWidth={1.75} />
            </Link>
          )}

          {user.role === "ADMIN" && (
            <Link
              href="/settings"
              className="ticket-card rounded-xl p-4 flex items-center justify-between hover:border-primary/60 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-surface-2 text-text flex items-center justify-center">
                  <Settings className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <span className="text-sm font-semibold">{dict.dashboard.goToSettings}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-muted" strokeWidth={1.75} />
            </Link>
          )}
        </div>
      </section>

      {/* Admin-Only Analytics Graphs (zero external chart library bloat) */}
      {user.role === "ADMIN" && stats.adminChart && (() => {
        const chart = stats.adminChart;
        const maxBar = Math.max(1, ...chart.series.map((p) => Math.max(p.sales, p.expenses)));
        const hasLedgerData = chart.sales7d > 0 || chart.expenses7d > 0;

        // Donut ring math (radius 42 -> circumference ~263.9)
        const totalTbl = Math.max(1, stats.totalTables);
        const circ = 2 * Math.PI * 42;
        const freeLen = (stats.freeTables / totalTbl) * circ;
        const occLen = (stats.occupiedTables / totalTbl) * circ;
        const billLen = (stats.billPendingTables / totalTbl) * circ;

        const availPct =
          stats.totalMenuItems > 0
            ? Math.round((stats.availableItems / stats.totalMenuItems) * 100)
            : 0;
        const soldPct = stats.totalMenuItems > 0 ? 100 - availPct : 0;

        return (
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-text">
                {dict.dashboard.adminAnalyticsTitle}
              </h2>
              <Link
                href="/ledger"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>{dict.dashboard.goToLedger}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* 7-Day Sales vs Expenses Bar Chart */}
              <div className="lg:col-span-7 ticket-card ticket-enter rounded-xl p-5 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-text">
                      {dict.dashboard.chart7DayTitle}
                    </h3>
                    <p
                      className={`text-xs font-semibold tabular-nums mt-0.5 ${
                        chart.profit7d >= 0 ? "text-success" : "text-danger"
                      }`}
                    >
                      {chart.profit7d >= 0 ? dict.dashboard.netProfit7d : dict.dashboard.netLoss7d}:{" "}
                      {formatCurrency(Math.abs(chart.profit7d), lang, user.currencySymbol)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-medium text-muted">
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

                {!hasLedgerData ? (
                  <p className="text-sm text-muted py-10 text-center">
                    {dict.dashboard.chart7DayEmpty}
                  </p>
                ) : (
                  <div className="overflow-x-auto no-scrollbar">
                    <div className="flex items-end justify-between gap-2 h-44 min-w-[290px] pt-3 border-b border-border px-1">
                      {chart.series.map((pt) => {
                        const sH = pt.sales > 0 ? Math.max(4, Math.round((pt.sales / maxBar) * 136)) : 0;
                        const eH =
                          pt.expenses > 0 ? Math.max(4, Math.round((pt.expenses / maxBar) * 136)) : 0;
                        return (
                          <div key={pt.date} className="flex-1 flex flex-col items-center gap-1.5">
                            <div className="flex items-end gap-1 h-[140px]">
                              <div
                                title={`${dict.ledger.sales}: ${formatCurrency(pt.sales, lang, user.currencySymbol)}`}
                                className="w-3.5 sm:w-4 rounded-t bg-success transition-all"
                                style={{ height: `${sH}px` }}
                              />
                              <div
                                title={`${dict.ledger.expenses}: ${formatCurrency(pt.expenses, lang, user.currencySymbol)}`}
                                className="w-3.5 sm:w-4 rounded-t bg-danger transition-all"
                                style={{ height: `${eH}px` }}
                              />
                            </div>
                            <span className="text-[10px] text-muted tabular-nums whitespace-nowrap">
                              {formatDate(pt.date, lang).split(" ")[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Right column: Table Occupancy Donut + Menu Availability Bars */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="ticket-card ticket-enter rounded-xl p-5 flex items-center gap-5">
                  <div className="relative w-28 h-28 shrink-0">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="var(--surface-2)" strokeWidth="11" />
                      {stats.freeTables > 0 && (
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="var(--success)"
                          strokeWidth="11"
                          strokeDasharray={`${freeLen} ${circ}`}
                          strokeDashoffset={0}
                        />
                      )}
                      {stats.occupiedTables > 0 && (
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="var(--danger)"
                          strokeWidth="11"
                          strokeDasharray={`${occLen} ${circ}`}
                          strokeDashoffset={-freeLen}
                        />
                      )}
                      {stats.billPendingTables > 0 && (
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="var(--warning)"
                          strokeWidth="11"
                          strokeDasharray={`${billLen} ${circ}`}
                          strokeDashoffset={-(freeLen + occLen)}
                        />
                      )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-2xl font-bold text-text tabular-nums leading-none">
                        {formatNumber(stats.totalTables, lang)}
                      </span>
                      <span className="text-[10px] text-muted mt-0.5">{dict.tables.title}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 text-xs min-w-0">
                    <h3 className="font-display text-base font-semibold text-text mb-1">
                      {dict.dashboard.chartTableStatusTitle}
                    </h3>
                    <span className="inline-flex items-center gap-2 text-text tabular-nums">
                      <span className="w-2.5 h-2.5 rounded-full bg-success shrink-0" />
                      {dict.tables.statusFree}: {formatNumber(stats.freeTables, lang)}
                    </span>
                    <span className="inline-flex items-center gap-2 text-text tabular-nums">
                      <span className="w-2.5 h-2.5 rounded-full bg-danger shrink-0" />
                      {dict.tables.statusOccupied}: {formatNumber(stats.occupiedTables, lang)}
                    </span>
                    <span className="inline-flex items-center gap-2 text-text tabular-nums">
                      <span className="w-2.5 h-2.5 rounded-full bg-warning shrink-0" />
                      {dict.tables.statusBillPending}: {formatNumber(stats.billPendingTables, lang)}
                    </span>
                  </div>
                </div>

                <div className="ticket-card ticket-enter rounded-xl p-5 flex flex-col gap-3">
                  <h3 className="font-display text-base font-semibold text-text">
                    {dict.dashboard.chartMenuStatusTitle}
                  </h3>
                  <div className="flex flex-col gap-2 text-xs">
                    <div className="flex items-center justify-between text-text tabular-nums">
                      <span>{dict.dashboard.availableItems}</span>
                      <span className="font-semibold text-success">
                        {formatNumber(stats.availableItems, lang)} ({formatNumber(availPct, lang)}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-surface-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-success transition-all"
                        style={{ width: `${availPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-text tabular-nums mt-1">
                      <span>{dict.dashboard.soldOutItems}</span>
                      <span className="font-semibold text-danger">
                        {formatNumber(stats.soldOutItems, lang)} ({formatNumber(soldPct, lang)}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-surface-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-danger transition-all"
                        style={{ width: `${soldPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Bottom Split: Build Phases (Admin/Manager) + Recent Activity (Admin only) */}
      {!isStaff && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 ticket-card rounded-xl p-6">
            <h2 className="font-display text-xl font-semibold text-text mb-4">
              {dict.dashboard.phaseRoadmapTitle}
            </h2>
            <div className="flex flex-col divide-y divide-border">
              {[
                { label: dict.dashboard.phase1Label, desc: dict.dashboard.phase1Desc, active: true },
                { label: dict.dashboard.phase2Label, desc: dict.dashboard.phase2Desc, active: false },
                { label: dict.dashboard.phase3Label, desc: dict.dashboard.phase3Desc, active: false },
                { label: dict.dashboard.phase4Label, desc: dict.dashboard.phase4Desc, active: false },
              ].map((p) => (
                <div key={p.label} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-0.5">
                  <span
                    className={`text-xs font-semibold ${
                      p.active ? "text-success" : "text-muted"
                    }`}
                  >
                    {p.label}
                  </span>
                  <p className="text-sm text-text">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {user.role === "ADMIN" && (
            <div className="lg:col-span-5 ticket-card rounded-xl p-6">
              <h2 className="font-display text-xl font-semibold text-text mb-4">
                {dict.dashboard.recentActivity}
              </h2>
              {stats.recentLogs.length === 0 ? (
                <p className="text-sm text-muted">{dict.dashboard.noActivity}</p>
              ) : (
                <div className="flex flex-col divide-y divide-border">
                  {stats.recentLogs.map((log) => (
                    <div key={log.id} className="py-2.5 first:pt-0 last:pb-0">
                      <p className="text-sm font-medium text-text">
                        {log.actorName} ·{" "}
                        <span className="text-xs font-mono text-muted">{log.action}</span>
                      </p>
                      <p className="text-xs text-muted tabular-nums">
                        {formatDateTime(log.createdAt, lang)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
