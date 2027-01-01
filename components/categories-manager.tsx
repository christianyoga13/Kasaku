"use client";

import { useState, useTransition } from "react";
import { Archive, ArchiveRestore, Plus, Sparkles } from "lucide-react";
import {
  createCategoryAction,
  seedDefaultCategoriesAction,
  toggleArchiveCategoryAction,
} from "@/app/actions/categories";
import type { Category, CategoryType } from "@/lib/types";

interface CategoriesManagerProps {
  categories: Category[];
  supabaseReady: boolean;
}

export function CategoriesManager({
  categories,
  supabaseReady,
}: CategoriesManagerProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<CategoryType>("expense");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");

  const handleCreate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!supabaseReady) {
      setError("Hubungkan Supabase di .env.local terlebih dahulu.");
      return;
    }

    const formData = new FormData();
    formData.set("name", name);
    formData.set("type", type);

    startTransition(async () => {
      const result = await createCategoryAction(formData);
      if (!result.ok) {
        setError(result.error ?? "Gagal menambah kategori.");
        return;
      }
      setName("");
    });
  };

  const handleSeed = () => {
    setError(null);
    startTransition(async () => {
      const result = await seedDefaultCategoriesAction();
      if (!result.ok) {
        setError(result.error ?? "Gagal membuat kategori default.");
      }
    });
  };

  const handleToggleArchive = (cat: Category) => {
    setError(null);
    startTransition(async () => {
      const result = await toggleArchiveCategoryAction(cat.id, !cat.is_archived);
      if (!result.ok) {
        setError(result.error ?? "Gagal memperbarui kategori.");
      }
    });
  };

  const renderGroup = (title: string, items: Category[]) => (
    <section className="space-y-2.5">
      <h2 className="font-display text-base font-semibold text-on-surface">
        {title}
      </h2>
      {items.length === 0 ? (
        <div className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest px-4 py-5 text-center text-xs text-on-surface-variant">
          Belum ada kategori.
        </div>
      ) : (
        <ul className="divide-y divide-outline-variant/40 rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest overflow-hidden">
          {items.map((cat) => (
            <li
              key={cat.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`truncate text-sm font-medium ${
                    cat.is_archived
                      ? "line-through text-on-surface-variant"
                      : "text-on-surface"
                  }`}
                >
                  {cat.name}
                </span>
                {cat.is_archived ? (
                  <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] text-on-surface-variant">
                    Arsip
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => handleToggleArchive(cat)}
                disabled={isPending || !supabaseReady}
                aria-label={cat.is_archived ? "Pulihkan kategori" : "Arsipkan kategori"}
                title={cat.is_archived ? "Pulihkan kategori" : "Arsipkan kategori"}
                className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface disabled:opacity-50"
              >
                {cat.is_archived ? (
                  <ArchiveRestore className="h-4 w-4" />
                ) : (
                  <Archive className="h-4 w-4" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div className="space-y-6">
      {/* Add Category Card */}
      <form
        onSubmit={handleCreate}
        className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3"
      >
        <div className="grid grid-cols-2 gap-2">
          {(["expense", "income"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-100 ease-out ${
                type === t
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-low text-on-surface-variant"
              }`}
            >
              {t === "expense" ? "Pengeluaran" : "Pemasukan"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama kategori baru"
            className="h-10 flex-1 rounded-[12px] border border-outline-variant bg-surface-container-low px-3 text-sm text-on-surface outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={isPending || !supabaseReady}
            aria-label="Tambah kategori"
            className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-on-primary transition-colors duration-100 ease-out hover:bg-primary-container disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah</span>
          </button>
        </div>

        {error ? (
          <p className="rounded-[12px] bg-error-container px-3 py-2 text-xs font-medium text-on-error-container">
            {error}
          </p>
        ) : null}
      </form>

      {/* One-click seed if empty */}
      {categories.length === 0 && supabaseReady ? (
        <button
          type="button"
          onClick={handleSeed}
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs font-semibold text-primary transition-colors duration-100 ease-out hover:bg-primary/15 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          <span>Isi kategori default Kasaku</span>
        </button>
      ) : null}

      {renderGroup("Kategori pengeluaran", expenseCategories)}
      {renderGroup("Kategori pemasukan", incomeCategories)}
    </div>
  );
}
