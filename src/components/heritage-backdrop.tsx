import React from "react";

/**
 * Bespoke Bengali dining-room architectural backdrop:
 * subtle scalloped arch, delicate alpona-inspired concentric rings,
 * and sparse slow-drifting sunlit brass motes. Pure inline SVG/CSS.
 */
export function HeritageBackdrop({ subtle = false }: { subtle?: boolean }) {
  return (
    <div
      className="pointer-events-none select-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Top-right antique scalloped arch & alpona mandala */}
      <svg
        viewBox="0 0 640 640"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`absolute -top-28 -right-28 w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] text-primary alpona-spin-slow ${
          subtle ? "opacity-[0.06]" : "opacity-[0.14] dark:opacity-[0.18]"
        }`}
      >
        <circle cx="320" cy="320" r="290" stroke="currentColor" strokeWidth="1" />
        <circle cx="320" cy="320" r="268" stroke="var(--brass)" strokeWidth="0.9" strokeDasharray="3 8" />
        <circle cx="320" cy="320" r="230" stroke="currentColor" strokeWidth="1" />
        <circle cx="320" cy="320" r="192" stroke="var(--accent)" strokeWidth="0.9" opacity="0.8" />
        <circle cx="320" cy="320" r="154" stroke="currentColor" strokeWidth="0.8" strokeDasharray="6 10" />
        <circle cx="320" cy="320" r="112" stroke="var(--brass)" strokeWidth="1" />

        {/* 12 petal curves inspired by traditional Bengali alpona */}
        {Array.from({ length: 12 }).map((_, i) => (
          <g key={i} transform={`rotate(${i * 30} 320 320)`}>
            <path
              d="M320 52C342 96 342 138 320 166C298 138 298 96 320 52Z"
              stroke="currentColor"
              strokeWidth="0.95"
              opacity="0.7"
            />
            <path
              d="M320 174C334 202 334 226 320 246C306 226 306 202 320 174Z"
              stroke="var(--accent)"
              strokeWidth="0.85"
              opacity="0.65"
            />
            <circle cx="320" cy="40" r="3" fill="var(--brass)" opacity="0.85" />
            <circle cx="320" cy="130" r="2.2" fill="var(--accent)" opacity="0.75" />
          </g>
        ))}
      </svg>

      {/* Bottom-left delicate banana-leaf botanical arch */}
      <svg
        viewBox="0 0 520 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`absolute -bottom-24 -left-24 w-[380px] h-[380px] sm:w-[500px] sm:h-[500px] text-primary alpona-breathe ${
          subtle ? "opacity-[0.05]" : "opacity-[0.13] dark:opacity-[0.17]"
        }`}
      >
        <path
          d="M40 480C40 280 200 120 400 120"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M72 480C72 300 218 152 396 152"
          stroke="var(--brass)"
          strokeWidth="0.9"
          strokeDasharray="4 9"
        />
        <path
          d="M112 480C112 326 238 196 392 196"
          stroke="var(--accent)"
          strokeWidth="0.9"
          opacity="0.75"
        />
        {/* Gentle botanical leaf strokes */}
        <path
          d="M148 390C118 354 114 316 140 292C166 318 172 356 148 390Z"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.75"
        />
        <path
          d="M214 300C186 266 184 232 208 212C232 234 236 268 214 300Z"
          stroke="var(--brass)"
          strokeWidth="1"
          opacity="0.75"
        />
        <path
          d="M294 228C272 200 274 172 296 156C316 174 318 202 294 228Z"
          stroke="var(--accent)"
          strokeWidth="0.95"
          opacity="0.7"
        />
        <circle cx="148" cy="390" r="3" fill="var(--accent)" opacity="0.7" />
        <circle cx="294" cy="228" r="2.5" fill="var(--brass)" opacity="0.8" />
      </svg>

      {/* Sparse warm sunlit brass motes (pure CSS drift, 60fps transform/opacity) */}
      {!subtle && (
        <>
          <span className="brass-mote" style={{ top: "18%", left: "14%", animationDelay: "0s" }} />
          <span className="brass-mote brass-mote-lg" style={{ top: "62%", left: "26%", animationDelay: "1.8s" }} />
          <span className="brass-mote" style={{ top: "30%", left: "48%", animationDelay: "3.1s" }} />
          <span className="brass-mote brass-mote-lg" style={{ top: "74%", left: "64%", animationDelay: "0.9s" }} />
          <span className="brass-mote" style={{ top: "24%", left: "82%", animationDelay: "2.4s" }} />
          <span className="brass-mote" style={{ top: "82%", left: "88%", animationDelay: "4.0s" }} />
        </>
      )}

      {/* Subtle top antique-brass hairline rule */}
      <div
        className="absolute top-0 inset-x-0 h-[3px]"
        style={{
          background:
            "linear-gradient(90deg, var(--primary) 0%, var(--brass) 50%, var(--accent) 100%)",
          opacity: subtle ? 0.55 : 0.85,
        }}
      />
    </div>
  );
}
