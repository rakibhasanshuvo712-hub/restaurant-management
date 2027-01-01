"use client";

import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { useApp } from "@/components/app-providers";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { dict } = useApp();
  return (
    <div className="min-h-screen bg-bg text-text flex items-center justify-center px-4">
      <div className="w-full max-w-md ticket-frame rounded-2xl p-8 text-center flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-danger-soft text-danger flex items-center justify-center">
          <AlertCircle className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h1 className="font-display text-2xl font-semibold text-text">
          {dict.common.unexpectedError}
        </h1>
        <button
          type="button"
          onClick={reset}
          className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
          <span>{dict.common.retry}</span>
        </button>
      </div>
    </div>
  );
}
