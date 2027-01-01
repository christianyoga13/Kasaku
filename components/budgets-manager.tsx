"use client";

import { useMemo, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Copy, Trash2 } from "lucide-react";
import {
  copyPreviousMonthBudgetsAction,
  deleteBudgetAction,
  upsertCategoryBudgetAction,
  upsertDailyLimitAction,
} from "@/app/actions/budgets";
import {
  formatMonthLabel,
  formatRupiah,
  getWIBDateKey,
  getWIBPeriodMonth,
  shiftPeriodMonth,
} from "@/lib/format";
import type { Budget, Category, Transaction } from "@/lib/types";

interface BudgetsManagerProps {
  categories: Category[];
  budgets: Budget[];
  transactions: Transaction[];
  initialMonth: string;
  todayKey: string;
  supabaseReady: boolean;
}

function formatDigits(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function BudgetsManager({
  categories,
  budgets,
  transactions,
  initialMonth,
  todayKey,
  supabaseReady,
}: BudgetsManagerProps) {
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
  const [editingDaily, setEditingDaily] = useState(false);
  const [dailyInput, setDailyInput] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catInput, setCatInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const expenseCategories = useMemo(
    () => categories.filter((c) => !c.is_archived && c.type === "expense"),
    [categories]
  );

  const dailyLimitBudget = useMemo(
    () =>
      budgets.find(
        (b) => b.budget_type === "daily_limit" && b.period_month === "default"
      ) ?? null,
    [budgets]
  );

  const monthlyBudgetsByCat = useMemo(() => {
    const map = new Map<string, Budget>();
    for (const b of budgets) {
      if (
        b.budget_type === "category_monthly" &&
        b.period_month === selectedMonth &&
        b.category_id
      ) {
        map.set(b.category_id, b);
      }
    }
    return map;
  }, [budgets, selectedMonth]);

  const { todayExpense, spentByCategory } = useMemo(() => {
    let today = 0;
    const byCat = new Map<string, number>();

    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      if (getWIBDateKey(tx.occurred_at) === todayKey) {
        today += tx.amount;
      }
      if (
        getWIBPeriodMonth(tx.occurred_at) === selectedMonth &&
        tx.category_id
      ) {
        byCat.set(tx.category_id, (byCat.get(tx.category_id) ?? 0) + tx.amount);
      }
    }

    return { todayExpense: today, spentByCategory: byCat };
  }, [transactions, selectedMonth, todayKey]);

  const totalMonthlyBudget = Array.from(monthlyBudgetsByCat.values()).reduce(
    (sum, b) => sum + b.amount,
    0
  );
  const totalBudgetedSpent = Array.from(monthlyBudgetsByCat.keys()).reduce(
    (sum, catId) => sum + (spentByCategory.get(catId) ?? 0),
    0
  );
  const totalMonthlyRemaining = totalMonthlyBudget - totalBudgetedSpent;

  const dailyPct = dailyLimitBudget
    ? Math.round((todayExpense / dailyLimitBudget.amount) * 100)
    : 0;
  const dailyBarColor =
    dailyPct > 100
      ? "bg-error"
      : dailyPct >= 80
        ? "bg-warning"
        : "bg-primary";

  const handleSaveDaily = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData();
    fd.set("amount", dailyInput.replace(/[^\d]/g, ""));
    startTransition(async () => {
      const res = await upsertDailyLimitAction(fd);
      if (!res.ok) {
        setError(res.error ?? "Gagal menyimpan batas harian.");
        return;
      }
      setEditingDaily(false);
    });
  };

  const handleSaveCategoryBudget = (
    e: React.FormEvent<HTMLFormElement>,
    categoryId: string
  ) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData();
    fd.set("category_id", categoryId);
    fd.set("period_month", selectedMonth);
    fd.set("amount", catInput.replace(/[^\d]/g, ""));
    startTransition(async () => {
      const res = await upsertCategoryBudgetAction(fd);
      if (!res.ok) {
        setError(res.error ?? "Gagal menyimpan budget kategori.");
        return;
      }
      setEditingCatId(null);
    });
  };

  return (
    <div className="space-y-5">
      {error ? (
        <p className="rounded-[12px] bg-error-container px-3 py-2 text-xs font-medium text-on-error-container">
          {error}
        </p>
      ) : null}

      {/* Daily Limit Card */}
      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-on-surface-variant">
              Batas harian
            </p>
            <p className="font-display text-lg font-bold text-on-surface tabular-nums">
              {dailyLimitBudget
                ? formatRupiah(dailyLimitBudget.amount)
                : "Belum diatur"}
            </p>
          </div>
          <button
            type="button"
            disabled={!supabaseReady || isPending}
            onClick={() => {
              setDailyInput(
                dailyLimitBudget ? formatDigits(String(dailyLimitBudget.amount)) : ""
              );
              setEditingDaily((v) => !v);
            }}
            className="rounded-full bg-surface-container-low px-3 py-1.5 text-xs font-semibold text-primary hover:bg-surface-container disabled:opacity-50"
          >
            {editingDaily ? "Batal" : dailyLimitBudget ? "Ubah" : "Atur"}
          </button>
        </div>

        {dailyLimitBudget ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-on-surface-variant">
                Hari ini {formatRupiah(todayExpense)}
              </span>
              <span
                className={
                  todayExpense > dailyLimitBudget.amount
                    ? "font-semibold text-error"
                    : "font-medium text-on-surface-variant"
                }
              >
                {todayExpense > dailyLimitBudget.amount
                  ? `Lewat ${formatRupiah(todayExpense - dailyLimitBudget.amount)}`
                  : `Sisa ${formatRupiah(dailyLimitBudget.amount - todayExpense)}`}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container">
              <div
                className={`h-full rounded-full transition-all duration-200 ${dailyBarColor}`}
                style={{ width: `${Math.min(100, dailyPct)}%` }}
              />
            </div>
          </div>
        ) : null}

        {editingDaily ? (
          <form onSubmit={handleSaveDaily} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              inputMode="numeric"
              required
              value={dailyInput}
              onChange={(e) => setDailyInput(formatDigits(e.target.value))}
              placeholder="Contoh: 150.000"
              className="h-10 flex-1 rounded-[12px] border border-outline-variant bg-surface-container-low px-3 text-sm text-on-surface tabular-nums outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={isPending}
              className="h-10 rounded-full bg-primary px-4 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50"
            >
              Simpan
            </button>
          </form>
        ) : null}
      </section>

      {/* Month Switcher + Copy Previous */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-full border border-outline-variant/60 bg-surface-container-lowest px-1.5 py-1">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftPeriodMonth(m, -1))}
            aria-label="Bulan sebelumnya"
            className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 text-xs font-semibold text-on-surface">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftPeriodMonth(m, 1))}
            aria-label="Bulan berikutnya"
            className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          disabled={!supabaseReady || isPending}
          onClick={() => {
            setError(null);
            startTransition(async () => {
              const res = await copyPreviousMonthBudgetsAction(selectedMonth);
              if (!res.ok) setError(res.error ?? "Gagal menyalin budget.");
            });
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/70 bg-surface-container-lowest px-3 py-1.5 text-xs font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-50"
        >
          <Copy className="h-3.5 w-3.5" />
          <span>Salin bulan lalu</span>
        </button>
      </div>

      {/* Monthly Total Summary */}
      {totalMonthlyBudget > 0 ? (
        <section className="grid grid-cols-2 gap-2.5">
          <div className="rounded-[12px] bg-surface-container-low px-3.5 py-2.5">
            <p className="text-[11px] text-on-surface-variant">
              Total budget bulan ini
            </p>
            <p className="font-display text-sm font-semibold text-on-surface tabular-nums">
              {formatRupiah(totalMonthlyBudget)}
            </p>
          </div>
          <div className="rounded-[12px] bg-surface-container-low px-3.5 py-2.5">
            <p className="text-[11px] text-on-surface-variant">
              {totalMonthlyRemaining < 0 ? "Lewat budget" : "Sisa budget"}
            </p>
            <p
              className={`font-display text-sm font-semibold tabular-nums ${
                totalMonthlyRemaining < 0 ? "text-error" : "text-success"
              }`}
            >
              {formatRupiah(Math.abs(totalMonthlyRemaining))}
            </p>
          </div>
        </section>
      ) : null}

      {/* Per-Category Monthly Budgets */}
      <section className="space-y-2.5">
        <h2 className="font-display text-base font-semibold text-on-surface">
          Budget per kategori
        </h2>

        {expenseCategories.length === 0 ? (
          <div className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest px-4 py-6 text-center text-xs text-on-surface-variant">
            Belum ada kategori pengeluaran. Tambah di Pengaturan &rarr; Kategori.
          </div>
        ) : (
          <div className="space-y-2.5">
            {expenseCategories.map((cat) => {
              const budget = monthlyBudgetsByCat.get(cat.id) ?? null;
              const spent = spentByCategory.get(cat.id) ?? 0;
              const pct = budget ? Math.round((spent / budget.amount) * 100) : 0;
              const barColor =
                pct > 100
                  ? "bg-error"
                  : pct >= 80
                    ? "bg-warning"
                    : "bg-primary";
              const isEditing = editingCatId === cat.id;

              return (
                <div
                  key={cat.id}
                  className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-on-surface">
                        {cat.name}
                      </p>
                      <p className="text-xs text-on-surface-variant tabular-nums">
                        {budget
                          ? `${formatRupiah(spent)} / ${formatRupiah(budget.amount)} (${pct}%)`
                          : spent > 0
                            ? `Terpakai ${formatRupiah(spent)} · belum ada budget`
                            : "Belum diatur"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {budget ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            setError(null);
                            startTransition(async () => {
                              const res = await deleteBudgetAction(budget.id);
                              if (!res.ok) setError(res.error ?? "Gagal menghapus.");
                            });
                          }}
                          aria-label={`Hapus budget ${cat.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={!supabaseReady || isPending}
                        onClick={() => {
                          setCatInput(
                            budget ? formatDigits(String(budget.amount)) : ""
                          );
                          setEditingCatId(isEditing ? null : cat.id);
                        }}
                        className="rounded-full bg-surface-container-low px-3 py-1 text-xs font-semibold text-primary hover:bg-surface-container disabled:opacity-50"
                      >
                        {isEditing ? "Batal" : budget ? "Ubah" : "Atur"}
                      </button>
                    </div>
                  </div>

                  {budget ? (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <p
                        className={`text-[11px] tabular-nums ${
                          spent > budget.amount
                            ? "font-semibold text-error"
                            : pct >= 80
                              ? "font-medium text-warning"
                              : "text-on-surface-variant"
                        }`}
                      >
                        {spent > budget.amount
                          ? `Lewat ${formatRupiah(spent - budget.amount)}`
                          : `Sisa ${formatRupiah(budget.amount - spent)}`}
                      </p>
                    </div>
                  ) : null}

                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleSaveCategoryBudget(e, cat.id)}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={catInput}
                        onChange={(e) => setCatInput(formatDigits(e.target.value))}
                        placeholder="Budget bulanan (Rp)"
                        className="h-9 flex-1 rounded-[10px] border border-outline-variant bg-surface-container-low px-3 text-xs text-on-surface tabular-nums outline-none focus:border-primary"
                      />
                      <button
                        type="submit"
                        disabled={isPending}
                        className="h-9 rounded-full bg-primary px-4 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50"
                      >
                        Simpan
                      </button>
                    </form>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
