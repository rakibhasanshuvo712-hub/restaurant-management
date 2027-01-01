"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "@/components/app-providers";
import { BrandMark } from "@/components/brand-mark";
import { toBengaliDigits } from "@/lib/i18n";

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  const { lang, dict } = useApp();
  const year = new Date().getFullYear();
  const yearLabel = lang === "bn" ? toBengaliDigits(year) : String(year);

  if (compact) {
    return (
      <footer className="mt-auto border-t border-border bg-surface/60 px-4 sm:px-6 lg:px-8 py-4 pb-20 lg:pb-4">
        <div className="w-full max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <p className="tabular-nums">
            © {yearLabel} {dict.appName} — {dict.common.footerRights}
          </p>
          <p>{dict.appTagline}</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative z-10 border-t border-border bg-surface">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
            <BrandMark className="w-5 h-5" />
          </div>
          <div>
            <p className="font-display text-base font-semibold text-text leading-tight">
              {dict.appName}
            </p>
            <p className="text-xs text-muted">{dict.common.footerTagline}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
          <Link href="/login" className="hover:text-primary transition font-medium">
            {dict.common.footerLogin}
          </Link>
          <Link href="/forgot-password" className="hover:text-primary transition font-medium">
            {dict.common.footerForgot}
          </Link>
          <span className="tabular-nums">
            © {yearLabel} {dict.appName}. {dict.common.footerRights}
          </span>
        </div>
      </div>
    </footer>
  );
}
