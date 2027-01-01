"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { useApp } from "@/components/app-providers";

export default function NotFoundPage() {
  const { dict } = useApp();
  return (
    <div className="min-h-screen bg-bg text-text flex items-center justify-center px-4">
      <div className="w-full max-w-md ticket-frame rounded-2xl p-8 text-center flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-surface-2 border border-border text-primary flex items-center justify-center">
          <Compass className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h1 className="font-display text-2xl font-semibold text-text">
          {dict.common.notFound}
        </h1>
        <Link
          href="/dashboard"
          className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>{dict.common.back}</span>
        </Link>
      </div>
    </div>
  );
}
