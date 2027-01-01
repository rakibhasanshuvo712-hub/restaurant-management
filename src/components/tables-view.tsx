"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Armchair, Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import type { Role } from "@prisma/client";
import { useApp } from "@/components/app-providers";
import { formatNumber } from "@/lib/i18n";
import {
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  GridSkeleton,
  Modal,
} from "@/components/ui-controls";

type TableRow = {
  id: string;
  number: number;
  labelBn: string;
  labelEn: string;
  capacity: number;
  status: "FREE" | "OCCUPIED" | "BILL_PENDING";
};

export function TablesView({ role }: { role: Role }) {
  const { lang, dict, toast } = useApp();
  const canEdit = role === "ADMIN" || role === "MANAGER";

  const [tables, setTables] = useState<TableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<"ALL" | TableRow["status"]>("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TableRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [numberVal, setNumberVal] = useState("");
  const [labelBn, setLabelBn] = useState("");
  const [labelEn, setLabelEn] = useState("");
  const [capacity, setCapacity] = useState("4");

  const [deleteTarget, setDeleteTarget] = useState<TableRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTables = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tables", { cache: "no-store" });
      if (!res.ok) throw new Error("LOAD_FAILED");
      const data = await res.json();
      setTables(data.tables ?? []);
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }, [dict.common.networkError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTables();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadTables]);

  function openCreate() {
    setEditing(null);
    setFormError(null);
    const nextNum = tables.length > 0 ? Math.max(...tables.map((t) => t.number)) + 1 : 1;
    setNumberVal(String(nextNum));
    setLabelBn(`টেবিল ${formatNumber(nextNum, "bn")}`);
    setLabelEn(`Table ${nextNum}`);
    setCapacity("4");
    setModalOpen(true);
  }

  function openEdit(table: TableRow) {
    setEditing(table);
    setFormError(null);
    setNumberVal(String(table.number));
    setLabelBn(table.labelBn);
    setLabelEn(table.labelEn);
    setCapacity(String(table.capacity));
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        number: Number(numberVal),
        labelBn,
        labelEn,
        capacity: Number(capacity),
      };
      const res = await fetch(editing ? `/api/tables/${editing.id}` : "/api/tables", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === "DUPLICATE_TABLE_NUMBER") setFormError(dict.tables.duplicateNumber);
        else setFormError(dict.common.unexpectedError);
        return;
      }
      setModalOpen(false);
      toast(dict.common.savedSuccess, "success");
      loadTables();
    } catch {
      setFormError(dict.common.networkError);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(table: TableRow, nextStatus: TableRow["status"]) {
    const prev = tables;
    setTables((cur) => cur.map((t) => (t.id === table.id ? { ...t, status: nextStatus } : t)));
    try {
      const res = await fetch(`/api/tables/${table.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("FAILED");
      toast(dict.common.savedSuccess, "success");
    } catch {
      setTables(prev);
      toast(dict.common.unexpectedError, "error");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/tables/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("FAILED");
      setDeleteTarget(null);
      toast(dict.common.deletedSuccess, "success");
      loadTables();
    } catch {
      toast(dict.common.unexpectedError, "error");
    } finally {
      setDeleting(false);
    }
  }

  const visibleTables =
    filterStatus === "ALL" ? tables : tables.filter((t) => t.status === filterStatus);

  function statusStyle(status: TableRow["status"]) {
    if (status === "FREE")
      return {
        border: "border-t-success",
        badge: "bg-success-soft text-success",
        label: dict.tables.statusFree,
      };
    if (status === "OCCUPIED")
      return {
        border: "border-t-danger",
        badge: "bg-danger-soft text-danger",
        label: dict.tables.statusOccupied,
      };
    return {
      border: "border-t-warning",
      badge: "bg-warning-soft text-warning",
      label: dict.tables.statusBillPending,
    };
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-text">{dict.tables.title}</h1>
          <p className="text-sm text-muted mt-1">{dict.tables.subtitle}</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="h-11 px-4 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 cursor-pointer shrink-0 w-fit"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>{dict.tables.addTable}</span>
          </button>
        )}
      </div>

      {/* Status Filters */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible gap-2">
        {(
          [
            { key: "ALL", label: dict.tables.filterAll },
            { key: "FREE", label: dict.tables.statusFree },
            { key: "OCCUPIED", label: dict.tables.statusOccupied },
            { key: "BILL_PENDING", label: dict.tables.statusBillPending },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterStatus(tab.key)}
            className={`h-11 px-4 rounded-lg text-sm font-medium border transition cursor-pointer shrink-0 ${
              filterStatus === tab.key
                ? "bg-primary text-white border-primary"
                : "bg-surface text-text border-border hover:bg-surface-2"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} onRetry={loadTables} />}

      {loading ? (
        <GridSkeleton count={6} />
      ) : visibleTables.length === 0 ? (
        <EmptyState
          icon={<Armchair className="w-6 h-6" strokeWidth={1.75} />}
          title={dict.tables.emptyTitle}
          body={canEdit ? dict.tables.emptyBody : dict.tables.emptyStaffBody}
          action={
            canEdit ? (
              <button
                type="button"
                onClick={openCreate}
                className="h-11 px-4 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span>{dict.tables.addTable}</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleTables.map((table, idx) => {
            const st = statusStyle(table.status);
            return (
              <div
                key={table.id}
                style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                className={`ticket-card ticket-enter ticket-hover rounded-xl p-5 border-t-4 ${st.border} flex flex-col gap-4`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-2xl font-semibold text-text tabular-nums leading-tight">
                      {lang === "bn" ? table.labelBn : table.labelEn}
                    </p>
                    <p className="text-xs text-muted mt-1 inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>
                        {formatNumber(table.capacity, lang)} {dict.tables.seats}
                      </span>
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-md text-xs font-semibold shrink-0 ${st.badge}`}>
                    {st.label}
                  </span>
                </div>

                {/* Quick Status Switcher */}
                <div className="grid grid-cols-3 gap-1.5">
                  {(["FREE", "OCCUPIED", "BILL_PENDING"] as const).map((next) => (
                    <button
                      key={next}
                      type="button"
                      onClick={() => handleStatusChange(table, next)}
                      className={`h-10 rounded-md text-xs font-medium border transition cursor-pointer ${
                        table.status === next
                          ? "bg-primary text-white border-primary"
                          : "bg-bg text-muted border-border hover:text-text"
                      }`}
                    >
                      {next === "FREE"
                        ? dict.tables.statusFree
                        : next === "OCCUPIED"
                          ? dict.tables.statusOccupied
                          : dict.tables.statusBillPending}
                    </button>
                  ))}
                </div>

                {canEdit && (
                  <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(table)}
                      aria-label={dict.common.edit}
                      className="h-9 px-3 rounded-lg border border-border bg-bg text-text text-xs font-medium hover:bg-surface-2 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{dict.common.edit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(table)}
                      aria-label={dict.common.delete}
                      className="h-9 px-3 rounded-lg border border-border bg-bg text-danger text-xs font-medium hover:bg-danger-soft inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editing ? dict.tables.editTable : dict.tables.addTable}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          {formError && <ErrorBanner message={formError} />}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-text mb-1">
                {dict.tables.tableNumber}
              </label>
              <input
                type="number"
                min={1}
                required
                value={numberVal}
                onChange={(e) => setNumberVal(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">
                {dict.tables.capacity}
              </label>
              <input
                type="number"
                min={1}
                max={40}
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.tables.labelBn}
            </label>
            <input
              type="text"
              required
              value={labelBn}
              onChange={(e) => setLabelBn(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.tables.labelEn}
            </label>
            <input
              type="text"
              required
              value={labelEn}
              onChange={(e) => setLabelEn(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="h-11 px-4 rounded-lg border border-border bg-surface text-text text-sm font-medium cursor-pointer"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
              <span>{saving ? dict.common.saving : dict.common.save}</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={dict.tables.deleteConfirmTitle}
        body={dict.tables.deleteConfirmBody}
        confirmLabel={deleting ? dict.common.deleting : dict.common.delete}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
