import type { Metadata } from "next";
import { Suspense } from "react";
import { Fraunces, Hind_Siliguri, Noto_Serif_Bengali, Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/app-providers";
import { getInitialPreferences } from "@/lib/preferences";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  weight: ["500", "600", "700"],
});

const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-serif-bn",
  display: "swap",
  weight: ["500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  variable: "--font-hind",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "রসনা ভোজ · Rosona Bhoj",
  description: "Bilingual restaurant management system for tables, menu, orders, and accounts.",
};

async function RootProviders({ children }: { children: React.ReactNode }) {
  const { language, theme } = await getInitialPreferences();
  return (
    <AppProviders initialLanguage={language} initialTheme={theme}>
      {children}
    </AppProviders>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      className={`${fraunces.variable} ${notoSerifBengali.variable} ${plusJakarta.variable} ${hindSiliguri.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased bg-bg text-text">
        <Suspense
          fallback={
            <div className="min-h-screen bg-bg text-text flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            </div>
          }
        >
          <RootProviders>{children}</RootProviders>
        </Suspense>
      </body>
    </html>
  );
}
