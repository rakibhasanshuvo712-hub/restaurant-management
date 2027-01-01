import React from "react";

export function BrandMark({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M14 11C14 8.8 15.6 8.2 15.6 6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="steam-line"
      />
      <path
        d="M21 11C21 8.8 22.6 8.2 22.6 6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="steam-line-delay"
      />
      <path
        d="M10.5 15.5H25.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M9 19C9 24.5228 12.929 29 18 29C23.071 29 27 24.5228 27 19V17.5C27 16.3954 26.1046 15.5 25 15.5H11C9.89543 15.5 9 16.3954 9 17.5V19Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 29H23.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="18" cy="21.5" r="1.5" fill="var(--accent)" />
    </svg>
  );
}

export function PlateFallbackMark({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="18" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.5" />
      <circle cx="24" cy="24" r="12" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
      <path
        d="M20 20C20 18.2 21.5 17.8 21.5 16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M26 20C26 18.2 27.5 17.8 27.5 16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M18 25.5H30C29.5 28.8 27 31 24 31C21 31 18.5 28.8 18 25.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
