import { cookies } from "next/headers";
import { LANG_COOKIE_NAME, THEME_COOKIE_NAME } from "@/lib/auth";
import type { AppLanguage, AppTheme } from "@/lib/i18n";

export async function getInitialPreferences(): Promise<{
  language: AppLanguage;
  theme: AppTheme | null;
}> {
  const cookieStore = await cookies();
  const langCookie = cookieStore.get(LANG_COOKIE_NAME)?.value;
  const themeCookie = cookieStore.get(THEME_COOKIE_NAME)?.value;

  return {
    language: langCookie === "en" ? "en" : "bn",
    theme: themeCookie === "dark" ? "dark" : themeCookie === "light" ? "light" : null,
  };
}
