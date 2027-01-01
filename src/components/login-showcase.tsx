"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  AlertCircle,
  Armchair,
  ArrowDown,
  Loader2,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import { formatCurrency, formatNumber } from "@/lib/i18n";
import { BrandMark } from "@/components/brand-mark";
import { LanguageToggle, ThemeToggle } from "@/components/ui-controls";

function HandiIllustration() {
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-24 h-16 sm:w-28 sm:h-20 text-primary"
      aria-hidden="true"
    >
      <path
        d="M44 28C44 21 50 18 47 11"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        className="steam-line"
      />
      <path
        d="M60 26C60 18 66 15 62 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="steam-line-delay"
      />
      <path
        d="M76 29C76 22 81 19 78 13"
        stroke="var(--accent)"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="steam-line-slow"
      />
      <path
        d="M26 39H94"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M22 46C22 64 38 76 60 76C82 76 98 64 98 46V43C98 40.7909 96.2091 39 94 39H26C23.7909 39 22 40.7909 22 43V46Z"
        fill="var(--surface)"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M36 53C42 58 78 58 84 53"
        stroke="var(--border-strong)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M40 76H80"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="60" cy="63" r="3" fill="var(--accent)" />
    </svg>
  );
}

function CornerMotif({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M0 160C35 160 60 135 60 100C60 65 85 40 120 40C145 40 165 20 165 0"
        stroke="currentColor"
        strokeWidth="1.2"
        opacity="0.35"
      />
      <path
        d="M0 125C25 125 45 105 45 80C45 55 65 35 90 35"
        stroke="var(--accent)"
        strokeWidth="1"
        strokeDasharray="4 6"
        opacity="0.45"
      />
      <circle cx="60" cy="100" r="3" fill="var(--accent)" opacity="0.5" />
      <circle cx="120" cy="40" r="2.5" fill="currentColor" opacity="0.35" />
    </svg>
  );
}

export function LoginShowcase({ dbConfigured }: { dbConfigured: boolean }) {
  const router = useRouter();
  const { lang, dict } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Signature animation: Steaming handi + kitchen pass rail ticket choreography
  useEffect(() => {
    if (!rootRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      duration: 0.95,
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Staggered editorial entrance on load
      gsap.from(".hero-arrive", {
        y: 22,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });

      // Handi rises gently on load
      gsap.from(".hero-handi", {
        y: 16,
        scale: 0.94,
        opacity: 0,
        duration: 0.85,
        ease: "power3.out",
      });

      // Pass rail tickets settle like pinned kitchen orders
      gsap.from(".pass-ticket", {
        y: -26,
        rotation: (i: number) => (i === 0 ? -4 : i === 1 ? 3.5 : -2),
        opacity: 0,
        duration: 0.8,
        stagger: 0.12,
        delay: 0.15,
        ease: "back.out(1.2)",
      });

      // Scroll-scrubbed choreography — tickets slide and fan on the rail
      if (heroRef.current) {
        gsap.to(".pass-ticket-1", {
          y: -30,
          x: -8,
          rotation: -3.2,
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.7,
          },
        });
        gsap.to(".pass-ticket-2", {
          y: -48,
          rotation: 2.4,
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.7,
          },
        });
        gsap.to(".pass-ticket-3", {
          y: -20,
          x: 8,
          rotation: -1.6,
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.7,
          },
        });
        gsap.to(".hero-handi", {
          y: -22,
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });
      }

      // Feature strip reveal on scroll
      gsap.from(".strip-item", {
        y: 26,
        opacity: 0,
        duration: 0.65,
        stagger: 0.11,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".strip-section",
          start: "top 86%",
          once: true,
        },
      });
    }, rootRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === "INVALID_CREDENTIALS") setError(dict.auth.invalidCredentials);
        else if (data.error === "ACCOUNT_BANNED") setError(dict.auth.accountBanned);
        else if (data.error === "RATE_LIMITED") setError(dict.auth.rateLimited);
        else if (data.error === "DATABASE_NOT_CONFIGURED") setError(dict.common.dbNotConfiguredBody);
        else setError(dict.common.unexpectedError);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }

  const tickerItems =
    lang === "bn"
      ? [
          "কাচ্চি বিরিয়ানি · ৳৩৮০",
          "টেবিল ১ · খালি",
          "চিকেন দম বিরিয়ানি · ৳২৬০",
          "বোরহানি · ৳৭০",
          "বাংলা / English",
          "দিন / রাত মোড",
        ]
      : [
          "Kacchi Biryani · ৳380",
          "Table 1 · Free",
          "Chicken Dum Biryani · ৳260",
          "Borhani · ৳70",
          "Bengali / English",
          "Day / Night Mode",
        ];

  return (
    <div ref={rootRef} className="min-h-screen bg-bg text-text cream-grid-bg relative overflow-x-clip">
      {/* Subtle heritage corner linework */}
      <CornerMotif className="pointer-events-none select-none w-44 h-44 text-primary fixed top-0 right-0 -scale-x-100 opacity-70 hidden sm:block" />
      <CornerMotif className="pointer-events-none select-none w-40 h-40 text-primary fixed bottom-0 left-0 opacity-50 hidden lg:block" />

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary text-white flex items-center justify-center shadow-sm">
            <BrandMark className="w-6 h-6" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold leading-tight text-text">
              {dict.appName}
            </p>
            <p className="text-xs text-muted">{dict.appTagline}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      {/* Hero + Login Split */}
      <section
        ref={heroRef}
        className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 lg:pt-10 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
      >
        {/* Left: Editorial Brand + Steaming Handi + Kitchen Ticket Rail */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="flex items-end gap-4">
            <div className="hero-handi shrink-0">
              <HandiIllustration />
            </div>
            <p className="hero-arrive text-xs font-semibold tracking-[0.14em] uppercase text-accent pb-2">
              {dict.auth.heroEyebrow}
            </p>
          </div>

          <h1 className="hero-arrive font-display text-4xl sm:text-5xl font-semibold leading-[1.12] text-text max-w-xl">
            {dict.auth.heroHeadline}
          </h1>
          <p className="hero-arrive text-base sm:text-lg text-muted max-w-lg leading-relaxed">
            {dict.auth.heroLead}
          </p>

          {/* Signature Kitchen Pass Rail visual — pure coded HTML/SVG */}
          <div className="hero-arrive relative mt-4 pt-3 pb-4">
            <div
              className="h-2.5 rounded-full bg-surface-2 border border-border-strong shadow-inner mb-5 relative"
              aria-hidden="true"
            >
              <div className="absolute left-12 -top-1 w-2 h-4 rounded-sm bg-border-strong" />
              <div className="absolute left-1/2 -top-1 w-2 h-4 rounded-sm bg-border-strong" />
              <div className="absolute right-12 -top-1 w-2 h-4 rounded-sm bg-border-strong" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="pass-ticket pass-ticket-1 ticket-card ticket-hover rounded-xl p-4 border-t-4 border-t-primary origin-top">
                <div className="flex items-center justify-between text-xs text-muted mb-2">
                  <span>{dict.auth.heroTicketLabel}</span>
                  <span className="font-semibold text-success">{dict.tables.statusFree}</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-xl font-semibold text-text">
                    {dict.tables.title}
                  </span>
                  <span className="tabular-nums text-2xl font-bold text-primary">
                    {formatNumber(8, lang)}
                  </span>
                </div>
                <p className="text-xs text-muted mt-1">{dict.auth.heroStatTables}</p>
              </div>

              <div className="pass-ticket pass-ticket-2 ticket-card ticket-hover rounded-xl p-4 border-t-4 border-t-accent origin-top">
                <div className="flex items-center justify-between text-xs text-muted mb-2">
                  <span>{dict.menu.title}</span>
                  <span className="tabular-nums font-semibold text-accent">
                    {formatCurrency(380, lang, "৳")}
                  </span>
                </div>
                <p className="font-display text-lg font-semibold text-text leading-snug">
                  {lang === "bn" ? "কাচ্চি বিরিয়ানি" : "Kacchi Biryani"}
                </p>
                <p className="text-xs text-success mt-1">{dict.menu.available}</p>
              </div>

              <div className="pass-ticket pass-ticket-3 ticket-card ticket-hover rounded-xl p-4 border-t-4 border-t-warning origin-top">
                <div className="flex items-center justify-between text-xs text-muted mb-2">
                  <span>{dict.auth.heroStatLang}</span>
                  <span className="font-semibold text-warning">{dict.tables.statusBillPending}</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-lg font-semibold text-text">
                    {lang === "bn" ? "টেবিল ৫" : "Table 5"}
                  </span>
                  <span className="tabular-nums text-sm font-bold text-text">
                    {dict.auth.heroStatLangValue}
                  </span>
                </div>
                <p className="text-xs text-muted mt-1">{dict.auth.heroStatMenu}</p>
              </div>
            </div>
          </div>

          <a
            href="#features"
            className="hero-arrive hidden lg:inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-primary transition w-fit"
          >
            <ArrowDown className="w-4 h-4" strokeWidth={1.75} />
            <span>{dict.auth.scrollHint}</span>
          </a>
        </div>

        {/* Right: Ticket Login Form */}
        <div className="lg:col-span-5 hero-arrive">
          <div className="ticket-frame rounded-2xl p-6 sm:p-8 bg-surface">
            <h2 className="font-display text-2xl font-semibold text-text mb-1">
              {dict.auth.loginTitle}
            </h2>
            <p className="text-sm text-muted mb-6">{dict.auth.loginSubtitle}</p>

            {!dbConfigured && (
              <div
                role="alert"
                className="mb-5 p-4 rounded-xl border border-warning/40 bg-warning-soft text-warning text-sm"
              >
                <p className="font-semibold mb-1">{dict.common.dbNotConfiguredTitle}</p>
                <p className="opacity-90">{dict.common.dbNotConfiguredBody}</p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl border border-danger/35 bg-danger-soft text-danger text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-text mb-1.5"
                >
                  {dict.auth.email}
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={dict.auth.emailPlaceholder}
                  className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text text-base placeholder:text-muted/70 focus:border-primary focus:bg-surface transition"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-text"
                  >
                    {dict.auth.password}
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    {dict.auth.forgotPassword}
                  </Link>
                </div>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={dict.auth.passwordPlaceholder}
                  className="w-full h-12 px-3.5 rounded-lg border border-border bg-bg text-text text-base placeholder:text-muted/70 focus:border-primary focus:bg-surface transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !dbConfigured}
                className="mt-2 w-full h-12 rounded-lg bg-primary text-white text-base font-medium hover:bg-primary-hover active:scale-[0.99] transition inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
                <span>{loading ? dict.auth.loggingIn : dict.auth.loginButton}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Editorial Ticker Strip */}
      <div className="ticker-wrap relative z-10 border-y border-border bg-primary text-white py-3 overflow-hidden select-none">
        <div className="ticker-track">
          {[...tickerItems, ...tickerItems].map((text, idx) => (
            <span
              key={idx}
              className="mx-8 text-xs sm:text-sm font-medium tracking-wide whitespace-nowrap inline-flex items-center gap-4 tabular-nums"
            >
              <span>{text}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" aria-hidden="true" />
            </span>
          ))}
        </div>
      </div>

      {/* Feature Strip — warm linen color block */}
      <section
        id="features"
        className="strip-section relative z-10 bg-surface-2/65"
      >
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="strip-item flex flex-col gap-2">
            <Armchair className="w-6 h-6 text-primary" strokeWidth={1.75} />
            <h3 className="font-display text-lg font-semibold text-text">
              {dict.auth.featureStrip1Title}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              {dict.auth.featureStrip1Desc}
            </p>
          </div>
          <div className="strip-item flex flex-col gap-2">
            <UtensilsCrossed className="w-6 h-6 text-accent" strokeWidth={1.75} />
            <h3 className="font-display text-lg font-semibold text-text">
              {dict.auth.featureStrip2Title}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              {dict.auth.featureStrip2Desc}
            </p>
          </div>
          <div className="strip-item flex flex-col gap-2">
            <ShieldCheck className="w-6 h-6 text-primary" strokeWidth={1.75} />
            <h3 className="font-display text-lg font-semibold text-text">
              {dict.auth.featureStrip3Title}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              {dict.auth.featureStrip3Desc}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
