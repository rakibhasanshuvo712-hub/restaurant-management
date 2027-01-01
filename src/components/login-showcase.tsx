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
import { formatNumber } from "@/lib/i18n";
import { BrandMark } from "@/components/brand-mark";
import { LanguageToggle, ThemeToggle } from "@/components/ui-controls";

export function LoginShowcase({ dbConfigured }: { dbConfigured: boolean }) {
  const router = useRouter();
  const { lang, dict } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Signature animation: Kitchen ticket rail settling & steam rising on scroll
  useEffect(() => {
    if (!rootRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      duration: 1.0,
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Immediate gentle arrival on load
      gsap.from(".hero-arrive", {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });

      // Signature scroll-scrubbed ticket pass parallax
      if (heroRef.current) {
        gsap.to(".pass-ticket-1", {
          y: -24,
          rotate: -2.2,
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        });
        gsap.to(".pass-ticket-2", {
          y: -40,
          rotate: 1.6,
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        });
      }

      // Feature strip reveal on scroll
      gsap.from(".strip-item", {
        y: 22,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".strip-section",
          start: "top 85%",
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

  return (
    <div ref={rootRef} className="min-h-screen bg-bg text-text cream-grid-bg">
      {/* Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary text-white flex items-center justify-center">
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
        className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 lg:pt-12 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
      >
        {/* Left: Editorial Brand + Signature Kitchen Ticket Rail */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <p className="hero-arrive text-xs font-semibold tracking-[0.14em] uppercase text-accent">
            {dict.auth.heroEyebrow}
          </p>
          <h1 className="hero-arrive font-display text-4xl sm:text-5xl font-semibold leading-[1.12] text-text max-w-xl">
            {dict.auth.heroHeadline}
          </h1>
          <p className="hero-arrive text-base sm:text-lg text-muted max-w-lg leading-relaxed">
            {dict.auth.heroLead}
          </p>

          {/* Signature Kitchen Pass Rail visual — pure coded HTML/SVG, zero slop */}
          <div className="hero-arrive relative mt-4 pt-4 pb-6">
            <div className="h-2 rounded-full bg-border-strong/70 border border-border mb-4" aria-hidden="true" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="pass-ticket-1 ticket-card rounded-xl p-4 border-t-4 border-t-primary">
                <div className="flex items-center justify-between text-xs text-muted mb-2">
                  <span>{dict.auth.heroTicketLabel}</span>
                  <span className="tabular-nums font-semibold text-success">{dict.tables.statusFree}</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-2xl font-semibold text-text">
                    {dict.tables.title}
                  </span>
                  <span className="tabular-nums text-2xl font-bold text-primary">
                    {formatNumber(8, lang)}
                  </span>
                </div>
                <p className="text-xs text-muted mt-1">{dict.auth.heroStatTables}</p>
              </div>

              <div className="pass-ticket-2 ticket-card rounded-xl p-4 border-t-4 border-t-accent">
                <div className="flex items-center justify-between text-xs text-muted mb-2">
                  <span>{dict.auth.heroStatLang}</span>
                  <span className="tabular-nums font-semibold text-accent">
                    {dict.auth.heroStatLangValue}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-2xl font-semibold text-text">
                    {dict.menu.title}
                  </span>
                  <span className="tabular-nums text-2xl font-bold text-accent">
                    {formatNumber(8, lang)}
                  </span>
                </div>
                <p className="text-xs text-muted mt-1">{dict.auth.heroStatMenu}</p>
              </div>
            </div>
          </div>

          <a
            href="#features"
            className="hero-arrive hidden lg:inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-text w-fit"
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

      {/* Feature Strip — varies rhythm with border-top hairline editorial row */}
      <section
        id="features"
        className="strip-section border-t border-border bg-surface"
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
