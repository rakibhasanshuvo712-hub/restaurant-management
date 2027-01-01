import React from "react";

/**
 * Bespoke Bengali dining-room architectural backdrop:
 * subtle scalloped arch, delicate alpona-inspired concentric mandala,
 * Bengal doorway curve, and sparse slow-drifting sunlit brass motes.
 * Pure inline SVG/CSS — zero heavy images or canvas overhead.
 */
export function HeritageBackdrop({ subtle = false }: { subtle?: boolean }) {
  return (
    <div
      className="pointer-events-none select-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Subtle antique Bengal arch framing the upper canvas */}
      {!subtle && (
        <svg
          viewBox="0 0 1200 220"
          fill="none"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute top-0 inset-x-0 w-full h-36 sm:h-48 text-primary opacity-[0.09] dark:opacity-[0.14]"
        >
          <path
            d="M0 190 Q300 40 600 18 Q900 40 1200 190"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M0 210 Q300 62 600 40 Q900 62 1200 210"
            stroke="var(--brass)"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
        </svg>
      )}

      {/* Top-right antique scalloped arch & alpona mandala (static for crisp 60fps mobile perf) */}
      <svg
        viewBox="0 0 640 640"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`absolute -top-28 -right-28 w-[420px] h-[420px] sm:w-[640px] sm:h-[640px] text-primary ${
          subtle ? "opacity-[0.075]" : "opacity-[0.20] dark:opacity-[0.25]"
        }`}
      >
        <circle cx="320" cy="320" r="290" stroke="currentColor" strokeWidth="1.1" />
        <circle cx="320" cy="320" r="268" stroke="var(--brass)" strokeWidth="1" strokeDasharray="3 8" />
        <circle cx="320" cy="320" r="230" stroke="currentColor" strokeWidth="1.05" />
        <circle cx="320" cy="320" r="192" stroke="var(--accent)" strokeWidth="0.95" opacity="0.85" />
        <circle cx="320" cy="320" r="154" stroke="currentColor" strokeWidth="0.85" strokeDasharray="6 10" />
        <circle cx="320" cy="320" r="112" stroke="var(--brass)" strokeWidth="1.05" />
        <circle cx="320" cy="320" r="68" stroke="var(--accent)" strokeWidth="0.9" strokeDasharray="3 6" />

        {Array.from({ length: 16 }).map((_, i) => (
          <g key={i} transform={`rotate(${i * 22.5} 320 320)`}>
            <path
              d="M320 48C340 92 340 136 320 164C300 136 300 92 320 48Z"
              stroke="currentColor"
              strokeWidth="0.95"
              opacity="0.72"
            />
            <path
              d="M320 174C333 200 333 226 320 246C307 226 307 200 320 174Z"
              stroke="var(--accent)"
              strokeWidth="0.85"
              opacity="0.68"
            />
            <circle cx="320" cy="36" r="3" fill="var(--brass)" opacity="0.9" />
            <circle cx="320" cy="128" r="2.2" fill="var(--accent)" opacity="0.8" />
          </g>
        ))}
      </svg>

      {/* Bottom-left delicate banana-leaf botanical arch */}
      <svg
        viewBox="0 0 520 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`absolute -bottom-24 -left-24 w-[320px] h-[320px] sm:w-[460px] sm:h-[460px] text-primary ${
          subtle ? "opacity-[0.05]" : "opacity-[0.14] dark:opacity-[0.18]"
        }`}
      >
        <path
          d="M40 480C40 280 200 120 400 120"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path
          d="M72 480C72 300 218 152 396 152"
          stroke="var(--brass)"
          strokeWidth="1"
          strokeDasharray="4 9"
        />
        <path
          d="M112 480C112 326 238 196 392 196"
          stroke="var(--accent)"
          strokeWidth="0.95"
          opacity="0.8"
        />
        <path
          d="M148 390C118 354 114 316 140 292C166 318 172 356 148 390Z"
          stroke="currentColor"
          strokeWidth="1.1"
          opacity="0.78"
        />
        <path
          d="M214 300C186 266 184 232 208 212C232 234 236 268 214 300Z"
          stroke="var(--brass)"
          strokeWidth="1.05"
          opacity="0.8"
        />
        <path
          d="M294 228C272 200 274 172 296 156C316 174 318 202 294 228Z"
          stroke="var(--accent)"
          strokeWidth="1"
          opacity="0.75"
        />
        <circle cx="148" cy="390" r="3" fill="var(--accent)" opacity="0.78" />
        <circle cx="294" cy="228" r="2.8" fill="var(--brass)" opacity="0.85" />
      </svg>

      {/* Sparse warm sunlit brass & terracotta motes drifting gently */}
      {!subtle && (
        <>
          <span className="brass-mote" style={{ top: "14%", left: "10%", animationDelay: "0s" }} />
          <span className="brass-mote brass-mote-lg" style={{ top: "58%", left: "22%", animationDelay: "1.6s" }} />
          <span className="brass-mote" style={{ top: "26%", left: "46%", animationDelay: "3.1s" }} />
          <span className="brass-mote brass-mote-lg" style={{ top: "70%", left: "62%", animationDelay: "0.9s" }} />
          <span className="brass-mote" style={{ top: "22%", left: "80%", animationDelay: "2.4s" }} />
          <span className="brass-mote brass-mote-lg" style={{ top: "80%", left: "86%", animationDelay: "3.8s" }} />
          <span className="brass-mote" style={{ top: "44%", left: "8%", animationDelay: "4.4s" }} />
          <span className="brass-mote" style={{ top: "86%", left: "40%", animationDelay: "2.1s" }} />
        </>
      )}

      {/* Subtle antique-brass corner diamond lattice (lightweight, crisp vector) */}
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`absolute bottom-8 right-6 w-24 h-24 sm:w-28 sm:h-28 text-accent hidden sm:block ${
          subtle ? "opacity-[0.09]" : "opacity-[0.22]"
        }`}
      >
        <path d="M60 12L108 60L60 108L12 60Z" stroke="var(--brass)" strokeWidth="1" />
        <path d="M60 28L92 60L60 92L28 60Z" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 5" />
        <circle cx="60" cy="60" r="4" fill="var(--brass)" opacity="0.7" />
      </svg>

      {/* Subtle top antique-brass hairline rule */}
      <div
        className="absolute top-0 inset-x-0 h-[3px]"
        style={{
          background:
            "linear-gradient(90deg, var(--primary) 0%, var(--brass) 50%, var(--accent) 100%)",
          opacity: subtle ? 0.55 : 0.9,
        }}
      />
    </div>
  );
}
