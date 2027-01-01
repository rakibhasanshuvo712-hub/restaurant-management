"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { useApp } from "@/components/app-providers";
import { ErrorBanner } from "@/components/ui-controls";

type SettingsData = {
  nameBn: string;
  nameEn: string;
  addressBn: string;
  addressEn: string;
  phone: string;
  logoUrl: string;
  vatEnabled: boolean;
  vatRate: number;
  currencySymbol: string;
  defaultLanguage: "bn" | "en";
  receiptFooterBn: string;
  receiptFooterEn: string;
};

export function SettingsView({ initial }: { initial: SettingsData }) {
  const router = useRouter();
  const { dict, toast } = useApp();

  const [form, setForm] = useState<SettingsData>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          vatRate: Number(form.vatRate),
          logoUrl: form.logoUrl || null,
          addressBn: form.addressBn || null,
          addressEn: form.addressEn || null,
          phone: form.phone || null,
          receiptFooterBn: form.receiptFooterBn || null,
          receiptFooterEn: form.receiptFooterEn || null,
        }),
      });
      if (!res.ok) {
        setError(dict.common.unexpectedError);
        return;
      }
      toast(dict.common.savedSuccess, "success");
      router.refresh();
    } catch {
      setError(dict.common.networkError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div className="border-b border-border pb-5">
        <h1 className="font-display text-3xl font-semibold text-text">{dict.settings.title}</h1>
        <p className="text-sm text-muted mt-1">{dict.settings.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="ticket-card rounded-xl p-6 flex flex-col gap-5">
        {error && <ErrorBanner message={error} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.nameBn}
            </label>
            <input
              type="text"
              required
              value={form.nameBn}
              onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.nameEn}
            </label>
            <input
              type="text"
              required
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.addressBn}
            </label>
            <input
              type="text"
              value={form.addressBn}
              onChange={(e) => setForm({ ...form, addressBn: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.addressEn}
            </label>
            <input
              type="text"
              value={form.addressEn}
              onChange={(e) => setForm({ ...form, addressEn: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.phone}
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text tabular-nums"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.logoUrl}
            </label>
            <input
              type="url"
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              placeholder="https://..."
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-border">
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.currencySymbol}
            </label>
            <input
              type="text"
              required
              maxLength={8}
              value={form.currencySymbol}
              onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.defaultLanguage}
            </label>
            <select
              value={form.defaultLanguage}
              onChange={(e) =>
                setForm({ ...form, defaultLanguage: e.target.value as "bn" | "en" })
              }
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            >
              <option value="bn">বাংলা</option>
              <option value="en">English</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.vatRate}
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={100}
              value={form.vatRate}
              onChange={(e) => setForm({ ...form, vatRate: Number(e.target.value) })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text tabular-nums"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm font-medium text-text cursor-pointer">
          <input
            type="checkbox"
            checked={form.vatEnabled}
            onChange={(e) => setForm({ ...form, vatEnabled: e.target.checked })}
            className="w-5 h-5 accent-primary"
          />
          <span>{dict.settings.vatEnabled}</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.receiptFooterBn}
            </label>
            <input
              type="text"
              value={form.receiptFooterBn}
              onChange={(e) => setForm({ ...form, receiptFooterBn: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.settings.receiptFooterEn}
            </label>
            <input
              type="text"
              value={form.receiptFooterEn}
              onChange={(e) => setForm({ ...form, receiptFooterEn: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-border">
          <button
            type="submit"
            disabled={saving}
            className="h-12 px-6 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <Save className="w-4 h-4" strokeWidth={1.75} />
            )}
            <span>{saving ? dict.common.saving : dict.common.save}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
