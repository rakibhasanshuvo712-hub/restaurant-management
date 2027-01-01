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
import { formatDateTime, formatNumber } from "@/lib/i18n";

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
