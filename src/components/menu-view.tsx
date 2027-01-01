"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import type { Role } from "@prisma/client";
import { useApp } from "@/components/app-providers";
import { formatCurrency } from "@/lib/i18n";
import { PlateFallbackMark } from "@/components/brand-mark";
import {
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  GridSkeleton,
  Modal,
} from "@/components/ui-controls";

type CategoryRow = {
  id: string;
  nameBn: string;
  nameEn: string;
  sortOrder: number;
  _count?: { items: number };
};

type MenuItemRow = {
  id: string;
  categoryId: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string | null;
  descriptionEn: string | null;
  price: number;
  photoUrl: string | null;
  isAvailable: boolean;
  category: { id: string; nameBn: string; nameEn: string };
};

function MenuItemPhoto({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="text-primary/60 flex flex-col items-center gap-1">
        <PlateFallbackMark className="w-14 h-14" />
      </div>
    );
  }
  return (
    // User-provided external menu photo URLs can come from any host; keep lazy loading + onError fallback.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
    />
  );
}

export function MenuView({
  role,
  currencySymbol,
}: {
  role: Role;
  currencySymbol: string;
}) {
  const { lang, dict, toast } = useApp();
  const canEdit = role === "ADMIN" || role === "MANAGER";

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [items, setItems] = useState<MenuItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState<"" | "available" | "sold_out">("");

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryRow | null>(null);
  const [catNameBn, setCatNameBn] = useState("");
  const [catNameEn, setCatNameEn] = useState("");
  const [catSortOrder, setCatSortOrder] = useState("0");
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);
  const [deleteCatTarget, setDeleteCatTarget] = useState<CategoryRow | null>(null);

  // Item modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemRow | null>(null);
  const [itemCategoryId, setItemCategoryId] = useState("");
  const [itemNameBn, setItemNameBn] = useState("");
  const [itemNameEn, setItemNameEn] = useState("");
  const [itemDescBn, setItemDescBn] = useState("");
  const [itemDescEn, setItemDescEn] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemPhotoUrl, setItemPhotoUrl] = useState("");
  const [itemAvailable, setItemAvailable] = useState(true);
  const [itemSaving, setItemSaving] = useState(false);
  const [itemError, setItemError] = useState<string | null>(null);
  const [deleteItemTarget, setDeleteItemTarget] = useState<MenuItemRow | null>(null);

  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.set("categoryId", selectedCategory);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (availabilityFilter) params.set("availability", availabilityFilter);

      const [catRes, itemRes] = await Promise.all([
        fetch("/api/categories", { cache: "no-store" }),
        fetch(`/api/menu?${params.toString()}`, { cache: "no-store" }),
      ]);
      if (!catRes.ok || !itemRes.ok) throw new Error("LOAD_FAILED");
      const catData = await catRes.json();
      const itemData = await itemRes.json();
      setCategories(catData.categories ?? []);
      setItems(itemData.items ?? []);
    } catch {
      setError(dict.common.networkError);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery, availabilityFilter, dict.common.networkError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadData]);

  function openCreateCategory() {
    setEditingCat(null);
    setCatError(null);
    setCatNameBn("");
    setCatNameEn("");
    setCatSortOrder(String(categories.length + 1));
    setCatModalOpen(true);
  }

  function openEditCategory(cat: CategoryRow) {
    setEditingCat(cat);
    setCatError(null);
    setCatNameBn(cat.nameBn);
    setCatNameEn(cat.nameEn);
    setCatSortOrder(String(cat.sortOrder));
    setCatModalOpen(true);
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    setCatError(null);
    setCatSaving(true);
    try {
      const res = await fetch(editingCat ? `/api/categories/${editingCat.id}` : "/api/categories", {
        method: editingCat ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameBn: catNameBn,
          nameEn: catNameEn,
          sortOrder: Number(catSortOrder),
        }),
      });
      if (!res.ok) {
        setCatError(dict.common.unexpectedError);
        return;
      }
      setCatModalOpen(false);
      toast(dict.common.savedSuccess, "success");
      loadData();
    } catch {
      setCatError(dict.common.networkError);
    } finally {
      setCatSaving(false);
    }
  }

  async function confirmDeleteCategory() {
    if (!deleteCatTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/categories/${deleteCatTarget.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === "CATEGORY_HAS_ITEMS") {
          toast(dict.menu.categoryHasItems, "error");
        } else {
          toast(dict.common.unexpectedError, "error");
        }
        return;
      }
      if (selectedCategory === deleteCatTarget.id) setSelectedCategory("");
      setDeleteCatTarget(null);
      toast(dict.common.deletedSuccess, "success");
      loadData();
    } finally {
      setDeleting(false);
    }
  }

  function openCreateItem() {
    setEditingItem(null);
    setItemError(null);
    setItemCategoryId(selectedCategory || categories[0]?.id || "");
    setItemNameBn("");
    setItemNameEn("");
    setItemDescBn("");
    setItemDescEn("");
    setItemPrice("");
    setItemPhotoUrl("");
    setItemAvailable(true);
    setItemModalOpen(true);
  }

  function openEditItem(item: MenuItemRow) {
    setEditingItem(item);
    setItemError(null);
    setItemCategoryId(item.categoryId);
    setItemNameBn(item.nameBn);
    setItemNameEn(item.nameEn);
    setItemDescBn(item.descriptionBn ?? "");
    setItemDescEn(item.descriptionEn ?? "");
    setItemPrice(String(item.price));
    setItemPhotoUrl(item.photoUrl ?? "");
    setItemAvailable(item.isAvailable);
    setItemModalOpen(true);
  }

  async function saveItem(e: React.FormEvent) {
    e.preventDefault();
    setItemError(null);
    const priceNum = Number(itemPrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setItemError(dict.menu.invalidPrice);
      return;
    }
    setItemSaving(true);
    try {
      const res = await fetch(editingItem ? `/api/menu/${editingItem.id}` : "/api/menu", {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: itemCategoryId,
          nameBn: itemNameBn,
          nameEn: itemNameEn,
          descriptionBn: itemDescBn || null,
          descriptionEn: itemDescEn || null,
          price: priceNum,
          photoUrl: itemPhotoUrl || null,
          isAvailable: itemAvailable,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setItemError(data.error === "VALIDATION_ERROR" ? dict.menu.invalidPhotoUrl : dict.common.unexpectedError);
        return;
      }
      setItemModalOpen(false);
      toast(dict.common.savedSuccess, "success");
      loadData();
    } catch {
      setItemError(dict.common.networkError);
    } finally {
      setItemSaving(false);
    }
  }

  async function toggleAvailability(item: MenuItemRow) {
    const next = !item.isAvailable;
    setItems((cur) => cur.map((m) => (m.id === item.id ? { ...m, isAvailable: next } : m)));
    try {
      const res = await fetch(`/api/menu/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: next }),
      });
      if (!res.ok) throw new Error("FAILED");
      toast(dict.common.savedSuccess, "success");
    } catch {
      setItems((cur) => cur.map((m) => (m.id === item.id ? { ...m, isAvailable: !next } : m)));
      toast(dict.common.unexpectedError, "error");
    }
  }

  async function confirmDeleteItem() {
    if (!deleteItemTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/menu/${deleteItemTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("FAILED");
      setDeleteItemTarget(null);
      toast(dict.common.deletedSuccess, "success");
      loadData();
    } catch {
      toast(dict.common.unexpectedError, "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-text">{dict.menu.title}</h1>
          <p className="text-sm text-muted mt-1">{dict.menu.subtitle}</p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openCreateCategory}
              className="h-11 px-4 rounded-lg border border-border bg-surface text-text text-sm font-medium hover:bg-surface-2 inline-flex items-center gap-2 cursor-pointer"
            >
              <Tag className="w-4 h-4 text-primary" strokeWidth={1.75} />
              <span>{dict.menu.addCategory}</span>
            </button>
            <button
              type="button"
              onClick={openCreateItem}
              disabled={categories.length === 0}
              className="h-11 px-4 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>{dict.menu.addItem}</span>
            </button>
          </div>
        )}
      </div>

      {/* Search & Availability Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={dict.menu.searchPlaceholder}
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-surface text-text text-sm focus:border-primary"
          />
        </div>
        <div className="flex gap-2">
          {(
            [
              { key: "", label: dict.common.all },
              { key: "available", label: dict.menu.filterAvailableOnly },
              { key: "sold_out", label: dict.menu.filterSoldOutOnly },
            ] as const
          ).map((f) => (
            <button
              key={f.key || "all"}
              type="button"
              onClick={() => setAvailabilityFilter(f.key)}
              className={`h-11 px-3.5 rounded-lg border text-sm font-medium cursor-pointer transition ${
                availabilityFilter === f.key
                  ? "bg-primary text-white border-primary"
                  : "bg-surface text-text border-border hover:bg-surface-2"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Pills — single-line horizontal swipe on mobile, wrap on desktop */}
      {categories.length > 0 && (
        <div className="flex flex-nowrap overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("")}
            className={`h-10 px-4 rounded-lg border text-sm font-medium cursor-pointer transition shrink-0 ${
              selectedCategory === ""
                ? "bg-accent text-white border-accent"
                : "bg-surface text-text border-border hover:bg-surface-2"
            }`}
          >
            {dict.menu.allCategories}
          </button>
          {categories.map((cat) => (
            <div key={cat.id} className="inline-flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`h-10 px-4 border text-sm font-medium cursor-pointer transition ${
                  canEdit ? "rounded-l-lg" : "rounded-lg"
                } ${
                  selectedCategory === cat.id
                    ? "bg-accent text-white border-accent"
                    : "bg-surface text-text border-border hover:bg-surface-2"
                }`}
              >
                {lang === "bn" ? cat.nameBn : cat.nameEn}
              </button>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => openEditCategory(cat)}
                  aria-label={dict.menu.editCategory}
                  className="h-10 px-2.5 border border-l-0 border-border bg-surface text-muted hover:text-text rounded-r-lg cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading ? (
        <GridSkeleton count={6} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<Tag className="w-6 h-6" strokeWidth={1.75} />}
          title={dict.menu.emptyCategoriesTitle}
          body={dict.menu.emptyCategoriesBody}
          action={
            canEdit ? (
              <button
                type="button"
                onClick={openCreateCategory}
                className="h-11 px-4 rounded-lg bg-primary text-white text-sm font-medium cursor-pointer"
              >
                {dict.menu.addCategory}
              </button>
            ) : undefined
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed className="w-6 h-6" strokeWidth={1.75} />}
          title={dict.menu.emptyItemsTitle}
          body={dict.menu.emptyItemsBody}
          action={
            canEdit ? (
              <button
                type="button"
                onClick={openCreateItem}
                className="h-11 px-4 rounded-lg bg-primary text-white text-sm font-medium cursor-pointer"
              >
                {dict.menu.addItem}
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, idx) => {
            const name = lang === "bn" ? item.nameBn : item.nameEn;
            const desc = lang === "bn" ? item.descriptionBn : item.descriptionEn;
            const catName = lang === "bn" ? item.category.nameBn : item.category.nameEn;
            return (
              <article
                key={item.id}
                style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                className={`group ticket-card ticket-enter ticket-hover rounded-xl overflow-hidden flex flex-col ${
                  !item.isAvailable ? "opacity-80" : ""
                }`}
              >
                <div className="h-36 bg-surface-2 border-b border-border flex items-center justify-center relative overflow-hidden">
                  <MenuItemPhoto src={item.photoUrl} alt={name} />
                  <span
                    className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
                      item.isAvailable
                        ? "bg-success-soft text-success border border-success/25"
                        : "bg-danger-soft text-danger border border-danger/25"
                    }`}
                  >
                    {item.isAvailable ? dict.menu.available : dict.menu.soldOut}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-muted">{catName}</p>
                      <h3 className="font-display text-lg font-semibold text-text leading-snug">
                        {name}
                      </h3>
                    </div>
                    <p className="font-display text-lg font-bold text-accent tabular-nums shrink-0">
                      {formatCurrency(item.price, lang, currencySymbol)}
                    </p>
                  </div>
                  {desc && <p className="text-sm text-muted line-clamp-2">{desc}</p>}

                  {canEdit && (
                    <div className="mt-auto pt-3 border-t border-border flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleAvailability(item)}
                        className={`h-9 px-3 rounded-lg text-xs font-medium border cursor-pointer transition ${
                          item.isAvailable
                            ? "border-danger/35 text-danger hover:bg-danger-soft"
                            : "border-success/35 text-success hover:bg-success-soft"
                        }`}
                      >
                        {item.isAvailable ? dict.menu.toggleSoldOut : dict.menu.toggleAvailable}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditItem(item)}
                          aria-label={dict.common.edit}
                          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border bg-bg text-text hover:bg-surface-2 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteItemTarget(item)}
                          aria-label={dict.common.delete}
                          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border bg-bg text-danger hover:bg-danger-soft cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Category Modal */}
      <Modal
        open={catModalOpen}
        title={editingCat ? dict.menu.editCategory : dict.menu.addCategory}
        onClose={() => setCatModalOpen(false)}
      >
        <form onSubmit={saveCategory} className="flex flex-col gap-4">
          {catError && <ErrorBanner message={catError} />}
          <div>
            <label className="block text-sm font-medium text-text mb-1">{dict.menu.nameBn}</label>
            <input
              type="text"
              required
              value={catNameBn}
              onChange={(e) => setCatNameBn(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">{dict.menu.nameEn}</label>
            <input
              type="text"
              required
              value={catNameEn}
              onChange={(e) => setCatNameEn(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">{dict.menu.sortOrder}</label>
            <input
              type="number"
              min={0}
              value={catSortOrder}
              onChange={(e) => setCatSortOrder(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text tabular-nums"
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            {editingCat ? (
              <button
                type="button"
                onClick={() => {
                  setCatModalOpen(false);
                  setDeleteCatTarget(editingCat);
                }}
                className="h-11 px-4 rounded-lg border border-danger/40 text-danger text-sm font-medium hover:bg-danger-soft cursor-pointer"
              >
                {dict.common.delete}
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="h-11 px-4 rounded-lg border border-border text-sm font-medium cursor-pointer"
              >
                {dict.common.cancel}
              </button>
              <button
                type="submit"
                disabled={catSaving}
                className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {catSaving && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
                <span>{dict.common.save}</span>
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Menu Item Modal */}
      <Modal
        open={itemModalOpen}
        title={editingItem ? dict.menu.editItem : dict.menu.addItem}
        onClose={() => setItemModalOpen(false)}
      >
        <form onSubmit={saveItem} className="flex flex-col gap-4">
          {itemError && <ErrorBanner message={itemError} />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-text mb-1">{dict.menu.category}</label>
              <select
                required
                value={itemCategoryId}
                onChange={(e) => setItemCategoryId(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === "bn" ? c.nameBn : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">
                {dict.menu.price} ({currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-text mb-1">{dict.menu.nameBn}</label>
              <input
                type="text"
                required
                value={itemNameBn}
                onChange={(e) => setItemNameBn(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">{dict.menu.nameEn}</label>
              <input
                type="text"
                required
                value={itemNameEn}
                onChange={(e) => setItemNameEn(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.menu.descriptionBn} <span className="text-muted text-xs">({dict.common.optional})</span>
            </label>
            <input
              type="text"
              value={itemDescBn}
              onChange={(e) => setItemDescBn(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.menu.descriptionEn} <span className="text-muted text-xs">({dict.common.optional})</span>
            </label>
            <input
              type="text"
              value={itemDescEn}
              onChange={(e) => setItemDescEn(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              {dict.menu.photoUrl} <span className="text-muted text-xs">({dict.common.optional})</span>
            </label>
            <input
              type="url"
              value={itemPhotoUrl}
              onChange={(e) => setItemPhotoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-11 px-3 rounded-lg border border-border bg-bg text-text"
            />
            <p className="text-xs text-muted mt-1">{dict.menu.photoUrlHint}</p>
          </div>
          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-text cursor-pointer">
            <input
              type="checkbox"
              checked={itemAvailable}
              onChange={(e) => setItemAvailable(e.target.checked)}
              className="w-5 h-5 accent-primary"
            />
            <span>{dict.menu.available}</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setItemModalOpen(false)}
              className="h-11 px-4 rounded-lg border border-border text-sm font-medium cursor-pointer"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={itemSaving}
              className="h-11 px-5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {itemSaving && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
              <span>{dict.common.save}</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteItemTarget)}
        title={dict.menu.deleteItemTitle}
        body={dict.menu.deleteItemBody}
        confirmLabel={deleting ? dict.common.deleting : dict.common.delete}
        loading={deleting}
        onConfirm={confirmDeleteItem}
        onCancel={() => setDeleteItemTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteCatTarget)}
        title={dict.menu.deleteCategoryTitle}
        body={dict.menu.deleteCategoryBody}
        confirmLabel={deleting ? dict.common.deleting : dict.common.delete}
        loading={deleting}
        onConfirm={confirmDeleteCategory}
        onCancel={() => setDeleteCatTarget(null)}
      />
    </div>
  );
}
