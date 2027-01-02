"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Ban, KeyRound, Loader2, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import type { Role } from "@prisma/client";
import { useApp } from "@/components/app-providers";
import { formatDate } from "@/lib/i18n";
import {
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  GridSkeleton,
  Modal,
} from "@/components/ui-controls";

type UserRow = {
  id: string;
  name: string;
  email: string | null;
  mobile: string | null;
  role: Role;
  staffPosition: "WAITER" | "CASHIER" | "KITCHEN" | null;
  isBanned: boolean;
  createdAt: string;
};

export function UsersView({
  currentUserId,
  currentRole,
}: {
  currentUserId: string;
  currentRole: Role;
}) {
  const { lang, dict, toast } = useApp();
  const isAdmin = currentRole === "ADMIN";

  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("STAFF");
  const [position, setPosition] = useState<"WAITER" | "CASHIER" | "KITCHEN">("WAITER");

  const [banTarget, setBanTarget] = useState<UserRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserRow | null>(null);
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [resetPwd, setResetPwd] = useState("");
  const [acting, setActing] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      if (!res.ok) throw new Error("LOAD_FAILED");
      const data = await res.json();
      setUsers(data.users ?? []);
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }, [dict.common.networkError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadUsers();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          mobile: mobile || undefined,
          email: email || undefined,
          password,
          role: isAdmin ? role : "STAFF",
          staffPosition: (isAdmin ? role : "STAFF") === "STAFF" ? position : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === "EMAIL_EXISTS") setFormError(dict.users.emailExists);
        else if (data.error === "MOBILE_EXISTS") setFormError(dict.users.mobileExists);
        else if (data.error === "MANAGER_ONLY_STAFF") setFormError(dict.users.managerOnlyStaff);
        else setFormError(dict.common.unexpectedError);
        return;
      }
      setAddOpen(false);
      setName("");
      setMobile("");
      setEmail("");
      setPassword("");
      toast(dict.common.savedSuccess, "success");
      loadUsers();
    } catch {
      setFormError(dict.common.networkError);
    } finally {
      setSaving(false);
    }
  }

  async function confirmBanToggle() {
    if (!banTarget) return;
    setActing(true);
    try {
      const res = await fetch(`/api/users/${banTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBanned: !banTarget.isBanned }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === "CANNOT_MODIFY_ADMIN") toast(dict.users.cannotModifyAdmin, "error");
        else if (data.error === "CANNOT_DELETE_SELF") toast(dict.users.cannotDeleteSelf, "error");
        else toast(dict.common.unexpectedError, "error");
        return;
      }
      setBanTarget(null);
      toast(dict.common.savedSuccess, "success");
      loadUsers();
    } finally {
      setActing(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setActing(true);
    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast(dict.common.unexpectedError, "error");
        return;
      }
      setDeleteTarget(null);
      toast(dict.common.deletedSuccess, "success");
      loadUsers();
    } finally {
      setActing(false);
    }
  }

  async function submitResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setActing(true);
    try {
      const res = await fetch(`/api/users/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetPassword: resetPwd }),
      });
      if (!res.ok) {
        toast(dict.common.unexpectedError, "error");
        return;
      }
      setResetTarget(null);
      setResetPwd("");
      toast(dict.users.resetPasswordDone, "success");
    } finally {
      setActing(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-text">{dict.users.title}</h1>
          <p className="text-sm text-muted mt-1">{dict.users.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setAddOpen(true);
          }}
          className="h-11 px-4 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 cursor-pointer w-fit"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>{dict.users.addUser}</span>
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadUsers} />}

      {loading ? (
        <GridSkeleton count={3} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" strokeWidth={1.75} />}
          title={dict.users.emptyTitle}
          body={dict.users.emptyBody}
        />
      ) : (
        <>
          {/* Mobile Stacked Cards (390px friendly — zero horizontal scroll) */}
          <div className="md:hidden flex flex-col gap-3">
            {users.map((u, idx) => {
              const isSelf = u.id === currentUserId;
              const canBan = !isSelf && (isAdmin || u.role === "STAFF");
              const canDelete = !isSelf && isAdmin;
              return (
                <article
                  key={u.id}
                  style={{ animationDelay: `${Math.min(idx * 45, 300)}ms` }}
                  className="ticket-card ticket-enter ticket-hover rounded-xl p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-text truncate">{u.name}</p>
                      <p className="text-xs text-muted truncate tabular-nums">
                        {u.mobile || u.email}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold shrink-0 ${
                        u.isBanned
                          ? "bg-danger-soft text-danger"
                          : "bg-success-soft text-success"
                      }`}
                    >
                      {u.isBanned ? dict.users.statusBanned : dict.users.statusActive}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-primary-soft text-primary font-medium">
                      {dict.roles[u.role]}
                      {u.staffPosition ? ` · ${dict.positions[u.staffPosition]}` : ""}
                    </span>
                    <span className="tabular-nums">{formatDate(u.createdAt, lang)}</span>
                  </div>
                  {(canBan || canDelete) && (
                    <div className="pt-3 border-t border-border flex items-center gap-2">
                      {canBan && (
                        <button
                          type="button"
                          onClick={() => setBanTarget(u)}
                          className={`flex-1 h-11 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            u.isBanned
                              ? "border-success/35 text-success hover:bg-success-soft"
                              : "border-warning/40 text-warning hover:bg-warning-soft"
                          }`}
                        >
                          {u.isBanned ? (
                            <>
                              <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                              <span>{dict.users.unban}</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-4 h-4" strokeWidth={1.75} />
                              <span>{dict.users.ban}</span>
                            </>
                          )}
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          aria-label={dict.users.deleteUser}
                          className="h-11 px-4 rounded-lg border border-border text-danger text-xs font-medium hover:bg-danger-soft inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block ticket-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-2 border-b border-border text-xs font-semibold text-muted uppercase tracking-wider">
                  <th className="py-3.5 px-4">{dict.users.name}</th>
                  <th className="py-3.5 px-4">{dict.users.role}</th>
                  <th className="py-3.5 px-4">{dict.common.status}</th>
                  <th className="py-3.5 px-4 hidden md:table-cell">{dict.users.createdAt}</th>
                  <th className="py-3.5 px-4 text-right">{dict.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {users.map((u) => {
                  const isSelf = u.id === currentUserId;
                  const canBan = !isSelf && (isAdmin || u.role === "STAFF");
                  const canDelete = !isSelf && isAdmin;
                  return (
                    <tr key={u.id} className="hover:bg-surface-2/40 transition">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-text">{u.name}</p>
                        <p className="text-xs text-muted tabular-nums">{u.mobile || u.email}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-primary-soft text-primary text-xs font-medium">
                          {dict.roles[u.role]}
                          {u.staffPosition ? ` · ${dict.positions[u.staffPosition]}` : ""}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ${
                            u.isBanned
                              ? "bg-danger-soft text-danger"
                              : "bg-success-soft text-success"
                          }`}
                        >
                          {u.isBanned ? dict.users.statusBanned : dict.users.statusActive}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell text-muted tabular-nums">
                        {formatDate(u.createdAt, lang)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          {canBan && (
                            <button
                              type="button"
                              onClick={() => setBanTarget(u)}
                              className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                                u.isBanned
                                  ? "border-success/35 text-success hover:bg-success-soft"
                                  : "border-warning/40 text-warning hover:bg-warning-soft"
                              }`}
                            >
                              {u.isBanned ? (
                                <>
                                  <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
                                  <span>{dict.users.unban}</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3.5 h-3.5" strokeWidth={1.75} />
                                  <span>{dict.users.ban}</span>
                                </>
                              )}
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(u);
                                setResetPwd("");
                              }}
                              aria-label={dict.users.resetPassword}
                              title={dict.users.resetPassword}
                              className="h-9 px-2.5 rounded-lg border border-border text-primary text-xs font-medium hover:bg-primary-soft inline-flex items-center gap-1 cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(u)}
                              aria-label={dict.users.deleteUser}
                              className="h-9 px-3 rounded-lg border border-border text-danger text-xs font-medium hover:bg-danger-soft inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}

      {/* Add User Modal */}
      <Modal
        open={addOpen}
        title={dict.users.addUser}
        onClose={() => setAddOpen(false)}
      >
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          {formError && <ErrorBanner message={formError} />}
          <div>
            <label className="block text-sm font-medium text-text mb-1">{dict.users.name}</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">{dict.users.mobile}</label>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text tabular-nums"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">{dict.users.email}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">{dict.users.password}</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
            <p className="text-xs text-muted mt-1">{dict.users.passwordHint}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-text mb-1">{dict.users.role}</label>
              <select
                value={isAdmin ? role : "STAFF"}
                disabled={!isAdmin}
                onChange={(e) => setRole(e.target.value as Role)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text disabled:opacity-70"
              >
                <option value="STAFF">{dict.roles.STAFF}</option>
                {isAdmin && <option value="MANAGER">{dict.roles.MANAGER}</option>}
                {isAdmin && <option value="ADMIN">{dict.roles.ADMIN}</option>}
              </select>
            </div>
            {(isAdmin ? role : "STAFF") === "STAFF" && (
              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  {dict.users.position}
                </label>
                <select
                  value={position}
                  onChange={(e) =>
                    setPosition(e.target.value as "WAITER" | "CASHIER" | "KITCHEN")
                  }
                  className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
                >
                  <option value="WAITER">{dict.positions.WAITER}</option>
                  <option value="CASHIER">{dict.positions.CASHIER}</option>
                  <option value="KITCHEN">{dict.positions.KITCHEN}</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="h-11 px-4 rounded-lg border border-border text-sm font-medium cursor-pointer"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
              <span>{dict.common.save}</span>
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        title={dict.users.resetPasswordTitle}
        onClose={() => setResetTarget(null)}
      >
        <form onSubmit={submitResetPassword} className="flex flex-col gap-4">
          <p className="text-sm text-muted">{resetTarget?.name}</p>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.password.newPassword}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={resetPwd}
              onChange={(e) => setResetPwd(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="h-11 px-4 rounded-lg border border-border text-sm cursor-pointer"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={acting}
              className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              {dict.common.save}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(banTarget)}
        title={dict.users.banConfirmTitle}
        body={dict.users.banConfirmBody}
        confirmLabel={banTarget?.isBanned ? dict.users.unban : dict.users.ban}
        danger={!banTarget?.isBanned}
        loading={acting}
        onConfirm={confirmBanToggle}
        onCancel={() => setBanTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={dict.users.deleteConfirmTitle}
        body={dict.users.deleteConfirmBody}
        confirmLabel={acting ? dict.common.deleting : dict.users.deleteUser}
        loading={acting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
