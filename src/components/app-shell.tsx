"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CreditCard,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  NotebookPen,
  Settings,
  Users,
  UtensilsCrossed,
  Armchair,
  Loader2,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { useApp } from "@/components/app-providers";
import { formatNumber } from "@/lib/i18n";
import { EXPIRY_WARNING_DAYS } from "@/lib/plans";
import { BrandMark } from "@/components/brand-mark";
import { HeritageBackdrop } from "@/components/heritage-backdrop";
import { SiteFooter } from "@/components/site-footer";
import { LanguageToggle, ThemeToggle } from "@/components/ui-controls";

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, dict } = useApp();
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: "/dashboard", label: dict.nav.dashboard, icon: LayoutDashboard, show: true },
    { href: "/tables", label: dict.nav.tables, icon: Armchair, show: true },
    { href: "/menu", label: dict.nav.menu, icon: UtensilsCrossed, show: true },
    {
      href: "/ledger",
      label: dict.nav.ledger,
      icon: NotebookPen,
      show: user.role === "ADMIN" || user.role === "MANAGER",
    },
    {
      href: "/users",
      label: dict.nav.users,
      icon: Users,
      show: user.role === "ADMIN" || user.role === "MANAGER",
    },
    {
      href: "/settings",
      label: dict.nav.settings,
      icon: Settings,
      show: user.role === "ADMIN",
    },
    {
      href: "/billing",
      label: dict.nav.billing,
      icon: CreditCard,
      show: user.role === "ADMIN",
    },
    {
      href: "/change-password",
      label: dict.nav.changePassword,
      icon: KeyRound,
      show: true,
    },
  ].filter((item) => item.show);

  const restaurantName = lang === "bn" ? user.restaurantNameBn : user.restaurantNameEn;
  const roleLabel = dict.roles[user.role];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg text-text cream-grid-bg flex flex-col lg:flex-row relative">
      <HeritageBackdrop subtle />
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-surface z-20">
        <div className="h-16 px-5 border-b border-border flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
            <BrandMark className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-semibold text-text truncate leading-tight">
              {restaurantName}
            </p>
            <p className="text-xs text-muted truncate">{dict.appTagline}</p>
          </div>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-1.5" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 h-11 px-3.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-primary text-white"
                    : "text-text hover:bg-surface-2"
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={1.75} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border bg-surface-2/50">
          <div className="mb-3">
            <p className="text-sm font-semibold text-text truncate">{user.name}</p>
            <p className="text-xs text-muted truncate">{roleLabel}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full h-11 px-3.5 rounded-lg border border-border bg-surface text-text text-sm font-medium hover:bg-danger-soft hover:text-danger hover:border-danger/30 inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <LogOut className="w-4 h-4" strokeWidth={1.75} />
            )}
            <span>{dict.nav.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0 relative z-10">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-border bg-surface flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-11 h-11 inline-flex items-center justify-center rounded-lg border border-border bg-surface text-text cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <Link href="/dashboard" className="lg:hidden flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
                <BrandMark className="w-5 h-5" />
              </div>
              <span className="font-display font-semibold text-base truncate">{restaurantName}</span>
            </Link>
            <div className="hidden lg:flex items-center gap-2 text-sm text-muted">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-primary-soft text-primary font-medium text-xs">
                {roleLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/45"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative w-72 max-w-[85vw] bg-surface border-r border-border flex flex-col z-10">
              <div className="h-16 px-4 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
                    <BrandMark className="w-5 h-5" />
                  </div>
                  <span className="font-display font-semibold truncate">{restaurantName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={dict.common.close}
                  className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-border text-muted cursor-pointer"
                >
                  <X className="w-5 h-5" strokeWidth={1.75} />
                </button>
              </div>
              <nav className="flex-1 p-4 flex flex-col gap-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 h-12 px-4 rounded-lg text-sm font-medium ${
                        active ? "bg-primary text-white" : "text-text hover:bg-surface-2"
                      }`}
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.75} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-border">
                <p className="text-sm font-semibold truncate">{user.name}</p>
                <p className="text-xs text-muted mb-3">{roleLabel}</p>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="w-full h-11 rounded-lg border border-border bg-surface text-text text-sm font-medium hover:bg-danger-soft hover:text-danger inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.75} />
                  <span>{dict.nav.logout}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Expiry Warning Banner for Restaurant Admin */}
        {user.role === "ADMIN" && user.daysLeft <= EXPIRY_WARNING_DAYS && user.daysLeft >= 0 && (
          <div className="bg-warning-soft border-b border-warning/35 px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-warning">
            <p className="font-medium tabular-nums">
              {dict.billing.warningBanner}: {formatNumber(user.daysLeft, lang)}{" "}
              {dict.billing.daysLeft}
            </p>
            <Link
              href="/billing"
              className="px-3 py-1 rounded-md bg-warning text-white text-xs font-semibold shrink-0"
            >
              {dict.nav.billing}
            </Link>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-8 lg:pb-10">
          {children}
        </main>

        <SiteFooter compact />

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-surface border-t border-border flex items-center justify-around px-2"
        >
          {navItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 min-w-[64px] h-12 rounded-lg text-xs font-medium ${
                  active ? "text-primary font-semibold" : "text-muted"
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2 : 1.75} />
                <span className="truncate max-w-[72px]">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
