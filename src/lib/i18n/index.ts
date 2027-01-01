import { bn } from "./bn";
import { en } from "./en";

export type AppLanguage = "bn" | "en";
export type AppTheme = "light" | "dark";
export type Dictionary = typeof bn | typeof en;

const dictionaries: Record<AppLanguage, Dictionary> = { bn, en };

export function getDictionary(lang: AppLanguage): Dictionary {
  return dictionaries[lang] ?? bn;
}

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

export function formatNumber(value: number | string, lang: AppLanguage): string {
  const num = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(num)) return lang === "bn" ? "০" : "0";
  const formatted = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(num);
  return lang === "bn" ? toBengaliDigits(formatted) : formatted;
}

export function formatCurrency(
  value: number | string,
  lang: AppLanguage,
  symbol = "৳"
): string {
  const num = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(num)) return `${symbol}${lang === "bn" ? "০" : "0"}`;
  const hasDecimals = Math.abs(num % 1) > 0.001;
  const formatted = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
  const localized = lang === "bn" ? toBengaliDigits(formatted) : formatted;
  return `${symbol}${localized}`;
}

export function formatDate(value: Date | string, lang: AppLanguage): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const formatted = new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  return lang === "bn" ? toBengaliDigits(formatted) : formatted;
}

export function formatDateTime(value: Date | string, lang: AppLanguage): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const formatted = new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  return lang === "bn" ? toBengaliDigits(formatted) : formatted;
}
