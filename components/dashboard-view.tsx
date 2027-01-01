"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TransactionList } from "@/components/transaction-list";
import {
  formatMonthLabel,
  formatRupiah,
  getWIBDateKey,
  getWIBPeriodMonth,
  shiftPeriodMonth,
} from "@/lib/format";
import type { Budget, Transaction } from "@/lib/types";

interface DashboardViewProps {
  transactions: Transaction[];
  budgets: Budget[];
  initialMonth: string;
  todayKey: string;
  hiddenBanksCount?: number;
  pendingFailedEmailsCount: number;
}

export function DashboardView({
  transactions,
  budgets,
  initialMonth,
  todayKey,
  hiddenBanksCount = 0,
  pendingFailedEmailsCount,
}: DashboardViewProps) {
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);

  const stats = useMemo(() => {
    let carryOverBalance = 0;
    let monthlyIncome = 0;
    let monthlyExpense = 0;
    let todayExpense = 0;
    let needsReviewCount = 0;
    const categoryTotals = new Map<string, { name: string; amount: number }>();
    const monthTransactions: Transaction[] = [];

    for (const tx of transactions) {
      if (tx.status === "needs_review") {
        needsReviewCount += 1;
      }

      const txMonth = getWIBPeriodMonth(tx.occurred_at);
      const txDate = getWIBDateKey(tx.occurred_at);

      if (txDate === todayKey && tx.type === "expense") {
        todayExpense += tx.amount;
      }

      // Accumulate carry-over balance from all months strictly before selectedMonth
      if (txMonth < selectedMonth) {
        if (tx.type === "income") carryOverBalance += tx.amount;
        else if (tx.type === "expense") carryOverBalance -= tx.amount;
        continue;
      }

      if (txMonth !== selectedMonth) continue;
      monthTransactions.push(tx);

      // Transfer is strictly excluded from income and expense totals
      if (tx.type === "income") {
        monthlyIncome += tx.amount;
      } else if (tx.type === "expense") {
        monthlyExpense += tx.amount;
        const catKey = tx.category_id ?? "uncategorized";
        const catName = tx.category?.name ?? "Tanpa kategori";
        const prev = categoryTotals.get(catKey);
        categoryTotals.set(catKey, {
          name: catName,
          amount: (prev?.amount ?? 0) + tx.amount,
        });
      }
    }

    const topCategories = Array.from(categoryTotals.values())
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);

    const dailyLimit =
      budgets.find(
        (b) => b.budget_type === "daily_limit" && b.period_month === "default"
      )?.amount ?? null;

    const monthlyBudgetTotal = budgets
      .filter(
        (b) =>
          b.budget_type === "category_monthly" &&
          b.period_month === selectedMonth
      )
      .reduce((sum, b) => sum + b.amount, 0);

    const monthlyNet = monthlyIncome - monthlyExpense;
    const totalBalance = carryOverBalance + monthlyNet;

    return {
      carryOverBalance,
      monthlyNet,
      monthlyIncome,
      monthlyExpense,
      monthlyBalance: totalBalance,
      todayExpense,
      dailyLimit,
      monthlyBudgetTotal,
      monthlyBudgetRemaining:
        monthlyBudgetTotal > 0 ? monthlyBudgetTotal - monthlyExpense : null,
      needsReviewCount,
      topCategories,
      recentTransactions: monthTransactions.slice(0, 6),
    };
  }, [transactions, budgets, selectedMonth, todayKey]);

  const isCurrentMonth = selectedMonth === initialMonth;

  return (
    <div className="space-y-6">
      {/* Header + Month Switcher */}
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-on-surface-variant">Kasaku</p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
            Ringkasan
          </h1>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-outline-variant/60 bg-surface-container-lowest px-1.5 py-1">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftPeriodMonth(m, -1))}
            aria-label="Bulan sebelumnya"
            className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-1.5 text-xs font-semibold text-on-surface">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftPeriodMonth(m, 1))}
            aria-label="Bulan berikutnya"
            className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Active Bank Filter Indicator */}
      {hiddenBanksCount > 0 ? (
        <Link
          href="/settings/banks"
          className="flex items-center justify-between rounded-[12px] border border-outline-variant/60 bg-surface-container-low px-3.5 py-2 text-xs text-on-surface-variant hover:bg-surface-container"
        >
          <span>
            Filter bank aktif ({hiddenBanksCount} sumber disembunyikan)
          </span>
          <span className="font-semibold text-primary">Ubah</span>
        </Link>
      ) : null}

      {/* Primary Balance Card */}
      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-5 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-on-surface-variant">
            {isCurrentMonth ? "Saldo saat ini" : "Saldo akhir bulan"}
          </p>
          <p
            className={`font-display text-[30px] leading-[36px] font-bold tracking-tight tabular-nums ${
              stats.monthlyBalance < 0 ? "text-error" : "text-primary"
            }`}
          >
            {formatRupiah(stats.monthlyBalance)}
          </p>
          {stats.carryOverBalance !== 0 ? (
            <p className="text-xs text-on-surface-variant tabular-nums">
              Sisa bulan lalu {formatRupiah(stats.carryOverBalance)} &middot;
              Bulan ini{" "}
              {formatRupiah(stats.monthlyNet, { showSign: true })}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-outline-variant/40">
          <div className="rounded-[12px] bg-surface-container-low p-3 space-y-1">
            <p className="text-xs text-on-surface-variant">
              {isCurrentMonth ? "Pengeluaran hari ini" : "Total pengeluaran"}
            </p>
            <p className="font-display text-base font-semibold text-on-surface tabular-nums">
              {formatRupiah(
                isCurrentMonth ? stats.todayExpense : stats.monthlyExpense
              )}
            </p>
            <p
              className={`text-xs tabular-nums ${
                isCurrentMonth &&
                stats.dailyLimit !== null &&
                stats.todayExpense > stats.dailyLimit
                  ? "font-semibold text-error"
                  : "text-on-surface-variant"
              }`}
            >
              {isCurrentMonth && stats.dailyLimit !== null
                ? stats.todayExpense > stats.dailyLimit
                  ? `Lewat batas ${formatRupiah(stats.todayExpense - stats.dailyLimit)}`
                  : `Sisa batas hari ini ${formatRupiah(stats.dailyLimit - stats.todayExpense)}`
                : isCurrentMonth
                  ? `Bulan ini ${formatRupiah(stats.monthlyExpense)}`
                  : "Transfer tidak dihitung"}
            </p>
          </div>
          <div className="rounded-[12px] bg-surface-container-low p-3 space-y-1">
            <p className="text-xs text-on-surface-variant">
              {stats.monthlyBudgetRemaining !== null
                ? "Sisa budget bulan ini"
                : "Pemasukan bulan ini"}
            </p>
            <p
              className={`font-display text-base font-semibold tabular-nums ${
                stats.monthlyBudgetRemaining !== null &&
                stats.monthlyBudgetRemaining < 0
                  ? "text-error"
                  : "text-success"
              }`}
            >
              {stats.monthlyBudgetRemaining !== null
                ? formatRupiah(stats.monthlyBudgetRemaining)
                : formatRupiah(stats.monthlyIncome)}
            </p>
            <Link
              href="/budgets"
              className="inline-block text-xs font-medium text-primary hover:underline"
            >
              {stats.monthlyBudgetRemaining !== null
                ? `Target ${formatRupiah(stats.monthlyBudgetTotal)}`
                : "Atur batas harian →"}
            </Link>
          </div>
        </div>
      </section>

      {/* Needs Review Indicator */}
      {stats.needsReviewCount + pendingFailedEmailsCount > 0 ? (
        <Link
          href="/review"
          className="rounded-[12px] border border-warning/30 bg-warning-container px-4 py-3 flex items-center justify-between gap-3 transition-opacity duration-100 hover:opacity-95"
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-on-warning-container">
              Perlu dicek
            </p>
            <p className="text-xs text-on-warning-container/80">
              {stats.needsReviewCount} transaksi &middot;{" "}
              {pendingFailedEmailsCount} email gagal terbaca
            </p>
          </div>
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-warning px-2 text-xs font-semibold text-on-warning tabular-nums">
            {stats.needsReviewCount + pendingFailedEmailsCount}
          </span>
        </Link>
      ) : null}

      {/* Top Categories Breakdown */}
      {stats.topCategories.length > 0 && stats.monthlyExpense > 0 ? (
        <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-on-surface">
              Pengeluaran per kategori
            </h2>
            <Link
              href="/reports"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Rekap &amp; CSV &rarr;
            </Link>
          </div>

          <div className="space-y-2.5">
            {stats.topCategories.map((cat) => {
              const pct = Math.min(
                100,
                Math.round((cat.amount / stats.monthlyExpense) * 100)
              );
              return (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-on-surface">
                      {cat.name}
                    </span>
                    <span className="text-on-surface-variant tabular-nums">
                      {formatRupiah(cat.amount)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Recent Transactions (Compact Ledger) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-on-surface">
            Transaksi terakhir
          </h2>
          <Link
            href="/transactions"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Lihat semua
          </Link>
        </div>

        <TransactionList
          transactions={stats.recentTransactions}
          emptyMessage="Belum ada transaksi di bulan ini. Tekan tombol + di bawah untuk mencatat."
        />
      </section>
    </div>
  );
}
