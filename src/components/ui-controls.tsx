"use client";

import React from "react";
import { AlertCircle, Globe, Loader2, Moon, Sun, X } from "lucide-react";
import { useApp } from "@/components/app-providers";

export function LanguageToggle() {
  const { lang, dict, toggleLanguage } = useApp();
  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={dict.common.language}
      className="inline-flex items-center gap-2 h-11 px-3 rounded-lg border border-border bg-surface text-text text-sm font-medium hover:bg-surface-2 active:scale-[0.98] transition cursor-pointer shrink-0"
    >
      <Globe className="w-4 h-4 text-primary" strokeWidth={1.75} />
      <span>{lang === "bn" ? dict.common.switchToEnglish : dict.common.switchToBengali}</span>
    </button>
  );
}

export function ThemeToggle() {
  const { theme, dict, toggleTheme } = useApp();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dict.common.theme}
      className="inline-flex items-center gap-2 h-11 px-3 rounded-lg border border-border bg-surface text-text text-sm font-medium hover:bg-surface-2 active:scale-[0.98] transition cursor-pointer shrink-0"
    >
      {theme === "light" ? (
        <>
          <Moon className="w-4 h-4 text-primary" strokeWidth={1.75} />
          <span className="hidden sm:inline">{dict.common.nightMode}</span>
        </>
      ) : (
        <>
          <Sun className="w-4 h-4 text-accent" strokeWidth={1.75} />
          <span className="hidden sm:inline">{dict.common.dayMode}</span>
        </>
      )}
    </button>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { dict } = useApp();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl ticket-frame p-6 bg-surface">
        <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-border">
          <h2 className="font-display text-xl font-semibold text-text">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.common.close}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-border text-muted hover:text-text hover:bg-surface-2 transition cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  loading,
  danger = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  loading?: boolean;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { dict } = useApp();
  if (!open) return null;

  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-base text-muted mb-6">{body}</p>
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="h-11 px-4 rounded-lg border border-border bg-surface text-text text-sm font-medium hover:bg-surface-2 disabled:opacity-60 cursor-pointer"
        >
          {dict.common.cancel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`h-11 px-5 rounded-lg text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer ${
            danger
              ? "bg-danger text-white hover:opacity-90"
              : "bg-primary text-white hover:bg-primary-hover"
          }`}
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { dict } = useApp();
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-danger/35 bg-danger-soft text-danger"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.75} />
        <p className="text-sm font-medium">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="h-10 px-4 rounded-lg border border-danger/40 bg-surface text-danger text-sm font-medium hover:bg-surface-2 cursor-pointer shrink-0"
        >
          {dict.common.retry}
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="ticket-card rounded-xl p-10 flex flex-col items-center text-center gap-3">
      <div className="w-14 h-14 rounded-full bg-surface-2 border border-border flex items-center justify-center text-primary">
        {icon}
      </div>
      <h3 className="font-display text-xl font-semibold text-text">{title}</h3>
      <p className="text-sm text-muted max-w-md">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-36 rounded-xl border border-border bg-surface-2 animate-pulse"
        />
      ))}
    </div>
  );
}
