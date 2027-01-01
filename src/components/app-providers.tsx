"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getDictionary, type AppLanguage, type AppTheme, type Dictionary } from "@/lib/i18n";

type ToastType = "success" | "error" | "info";
type ToastItem = { id: string; message: string; type: ToastType };

type AppContextValue = {
  lang: AppLanguage;
  theme: AppTheme;
  dict: Dictionary;
  setLanguage: (next: AppLanguage) => void;
  toggleLanguage: () => void;
  setTheme: (next: AppTheme) => void;
  toggleTheme: () => void;
  toast: (message: string, type?: ToastType) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({
  children,
  initialLanguage,
  initialTheme,
}: {
  children: React.ReactNode;
  initialLanguage: AppLanguage;
  initialTheme: AppTheme | null;
}) {
  const [lang, setLangState] = useState<AppLanguage>(initialLanguage);
  const [theme, setThemeState] = useState<AppTheme>(initialTheme ?? "light");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Respect system preference on first visit when no cookie is set
  useEffect(() => {
    if (initialTheme !== null) {
      document.documentElement.classList.toggle("dark", initialTheme === "dark");
      return;
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = (isDark: boolean) => {
      const resolved: AppTheme = isDark ? "dark" : "light";
      document.documentElement.classList.toggle("dark", isDark);
      setThemeState(resolved);
    };
    const rafId = requestAnimationFrame(() => apply(mq.matches));
    const onChange = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener("change", onChange);
    return () => {
      cancelAnimationFrame(rafId);
      mq.removeEventListener("change", onChange);
    };
  }, [initialTheme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const persistPreference = useCallback((patch: { language?: AppLanguage; theme?: AppTheme }) => {
    if (patch.language) {
      document.cookie = `rosona_lang=${patch.language}; path=/; max-age=31536000; samesite=lax`;
    }
    if (patch.theme) {
      document.cookie = `rosona_theme=${patch.theme}; path=/; max-age=31536000; samesite=lax`;
    }
    fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => {
      // Cookie already updated locally
    });
  }, []);

  const setLanguage = useCallback(
    (next: AppLanguage) => {
      setLangState(next);
      persistPreference({ language: next });
    },
    [persistPreference]
  );

  const toggleLanguage = useCallback(() => {
    setLangState((prev) => {
      const next: AppLanguage = prev === "bn" ? "en" : "bn";
      persistPreference({ language: next });
      return next;
    });
  }, [persistPreference]);

  const setTheme = useCallback(
    (next: AppTheme) => {
      setThemeState(next);
      document.documentElement.classList.toggle("dark", next === "dark");
      persistPreference({ theme: next });
    },
    [persistPreference]
  );

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: AppTheme = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      persistPreference({ theme: next });
      return next;
    });
  }, [persistPreference]);

  const toast = useCallback((message: string, type: ToastType = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      theme,
      dict: getDictionary(lang),
      setLanguage,
      toggleLanguage,
      setTheme,
      toggleTheme,
      toast,
    }),
    [lang, theme, setLanguage, toggleLanguage, setTheme, toggleTheme, toast]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-[calc(100vw-2rem)]"
        aria-live="polite"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`px-4 py-3 rounded-lg border text-sm font-medium shadow-lg transition-all ${
              item.type === "success"
                ? "bg-success-soft border-success/40 text-success"
                : item.type === "error"
                  ? "bg-danger-soft border-danger/40 text-danger"
                  : "bg-surface border-border-strong text-text"
            }`}
          >
            {item.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProviders");
  }
  return ctx;
}
