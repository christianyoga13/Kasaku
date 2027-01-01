"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { buildTransactionsCsv, triggerCsvDownload } from "@/lib/csv";
import {
  formatMonthLabel,
  formatRupiah,
  getWIBDateKey,
  getWIBPeriodMonth,
  shiftPeriodMonth,
} from "@/lib/format";
import type { Budget, Transaction } from "@/lib/types";

interface AnalyticsViewProps {
  transactions: Transaction[];
  budgets: Budget[];
  initialMonth: string;
}

function getDaysInMonth(periodMonth: string): number {
  const [y, m] = periodMonth.split("-").map((v) => Number.parseInt(v, 10));
  if (!Number.isFinite(y) || !Number.isFinite(m)) return 30;
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function AnalyticsView({
  transactions,
  budgets,
  initialMonth,
}: AnalyticsViewProps) {
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);

  const dailyLimit = useMemo(
    () =>
      budgets.find(
        (b) => b.budget_type === "daily_limit" && b.period_month === "default"
      )?.amount ?? null,
    [budgets]
  );

  const analytics = useMemo(() => {
    const daysCount = getDaysInMonth(selectedMonth);
    const dailyTotals = Array.from({ length: daysCount }, (_, idx) => ({
      day: idx + 1,
      expense: 0,
    }));

    const weeklyTotals = [
      { label: "M1", range: "1–7", expense: 0, count: 0 },
      { label: "M2", range: "8–14", expense: 0, count: 0 },
      { label: "M3", range: "15–21", expense: 0, count: 0 },
      { label: "M4", range: "22–28", expense: 0, count: 0 },
      { label: "M5", range: `29–${daysCount}`, expense: 0, count: 0 },
    ];

    const categoryMap = new Map<string, { name: string; amount: number; count: number }>();
    const monthTransactions: Transaction[] = [];

    let totalExpense = 0;
    let totalIncome = 0;
    let activeExpenseDays = 0;

    for (const tx of transactions) {
      if (getWIBPeriodMonth(tx.occurred_at) !== selectedMonth) continue;
      monthTransactions.push(tx);

      if (tx.type === "income") {
        totalIncome += tx.amount;
        continue;
      }
      if (tx.type !== "expense") continue; // strictly exclude transfer

      totalExpense += tx.amount;

      const dateKey = getWIBDateKey(tx.occurred_at);
      const dayNum = Number.parseInt(dateKey.slice(8, 10), 10);
      if (dayNum >= 1 && dayNum <= daysCount) {
        dailyTotals[dayNum - 1].expense += tx.amount;
        const weekIdx = Math.min(4, Math.floor((dayNum - 1) / 7));
        weeklyTotals[weekIdx].expense += tx.amount;
        weeklyTotals[weekIdx].count += 1;
      }

      const catKey = tx.category_id ?? "uncategorized";
      const catName = tx.category?.name ?? "Tanpa kategori";
      const prev = categoryMap.get(catKey);
      categoryMap.set(catKey, {
        name: catName,
        amount: (prev?.amount ?? 0) + tx.amount,
        count: (prev?.count ?? 0) + 1,
      });
    }

    for (const d of dailyTotals) {
      if (d.expense > 0) activeExpenseDays += 1;
    }

    const avgDailyExpense =
      activeExpenseDays > 0 ? Math.round(totalExpense / activeExpenseDays) : 0;

    const visibleWeeks =
      daysCount > 28 ? weeklyTotals : weeklyTotals.slice(0, 4);
    const maxWeekExpense = Math.max(1, ...visibleWeeks.map((w) => w.expense));
    const maxDailyExpense = Math.max(
      1,
      dailyLimit ?? 0,
      ...dailyTotals.map((d) => d.expense)
    );

    const categories = Array.from(categoryMap.values()).sort(
      (a, b) => b.amount - a.amount
    );

    return {
      monthTransactions,
      totalExpense,
      totalIncome,
      avgDailyExpense,
      activeExpenseDays,
      visibleWeeks,
      maxWeekExpense,
      dailyTotals,
      maxDailyExpense,
      categories,
    };
  }, [transactions, selectedMonth, dailyLimit]);

  const handleExportMonthCsv = () => {
    const csv = buildTransactionsCsv(analytics.monthTransactions);
    triggerCsvDownload(csv, `kasaku-${selectedMonth}.csv`);
  };

  return (
    <div className="space-y-5">
      {/* Month Switcher + Export CSV */}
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
          disabled={analytics.monthTransactions.length === 0}
          onClick={handleExportMonthCsv}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary transition-colors duration-100 ease-out hover:bg-primary-container disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-3 gap-2">
        <div className="rounded-[12px] border border-outline-variant/50 bg-surface-container-lowest p-3 space-y-0.5">
          <p className="text-[11px] text-on-surface-variant">Pengeluaran</p>
          <p className="font-display text-xs sm:text-sm font-bold text-on-surface tabular-nums truncate">
            {formatRupiah(analytics.totalExpense)}
          </p>
        </div>
        <div className="rounded-[12px] border border-outline-variant/50 bg-surface-container-lowest p-3 space-y-0.5">
          <p className="text-[11px] text-on-surface-variant">Pemasukan</p>
          <p className="font-display text-xs sm:text-sm font-bold text-success tabular-nums truncate">
            {formatRupiah(analytics.totalIncome)}
          </p>
        </div>
        <div className="rounded-[12px] border border-outline-variant/50 bg-surface-container-lowest p-3 space-y-0.5">
          <p className="text-[11px] text-on-surface-variant">Rata-rata/hari</p>
          <p className="font-display text-xs sm:text-sm font-bold text-primary tabular-nums truncate">
            {formatRupiah(analytics.avgDailyExpense)}
          </p>
        </div>
      </section>

      {/* Weekly Recap Chart */}
      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-on-surface">
            Rekap mingguan
          </h2>
          <span className="text-[11px] text-on-surface-variant">
            Tanpa transfer
          </span>
        </div>

        <div className="grid grid-cols-5 items-end gap-2 h-32 pt-4">
          {analytics.visibleWeeks.map((week) => {
            const pct =
              week.expense > 0
                ? Math.max(8, Math.round((week.expense / analytics.maxWeekExpense) * 100))
                : 4;
            const isPeak =
              week.expense > 0 && week.expense === analytics.maxWeekExpense;
            return (
              <div
                key={week.label}
                className="flex h-full flex-col items-center justify-end gap-1.5"
              >
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className={`w-full max-w-[36px] rounded-t-[8px] transition-all duration-200 ${
                      week.expense === 0
                        ? "bg-surface-container"
                        : isPeak
                          ? "bg-secondary"
                          : "bg-primary"
                    }`}
                    style={{ height: `${pct}%` }}
                    title={`${week.label} (${week.range}): ${formatRupiah(week.expense)}`}
                  />
                </div>
                <div className="text-center leading-tight">
                  <p className="text-[11px] font-semibold text-on-surface">
                    {week.label}
                  </p>
                  <p className="font-mono text-[10px] text-on-surface-variant tabular-nums">
                    {week.range}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <ul className="divide-y divide-outline-variant/40 pt-2 border-t border-outline-variant/40">
          {analytics.visibleWeeks.map((week) => (
            <li
              key={week.label}
              className="flex items-center justify-between py-2 text-xs"
            >
              <span className="text-on-surface-variant">
                <strong className="font-semibold text-on-surface">
                  {week.label}
                </strong>{" "}
                (tgl {week.range}) &middot; {week.count} transaksi
              </span>
              <span className="font-semibold text-on-surface tabular-nums">
                {formatRupiah(week.expense)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Daily Trend SVG Chart */}
      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-on-surface">
            Tren pengeluaran harian
          </h2>
          {dailyLimit ? (
            <span className="text-[11px] text-error tabular-nums">
              Garis batas: {formatRupiah(dailyLimit)}
            </span>
          ) : null}
        </div>

        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${analytics.dailyTotals.length * 10} 80`}
            className="h-24 w-full"
            role="img"
            aria-label="Grafik tren pengeluaran harian"
          >
            {dailyLimit ? (
              <line
                x1={0}
                x2={analytics.dailyTotals.length * 10}
                y1={80 - (dailyLimit / analytics.maxDailyExpense) * 72}
                y2={80 - (dailyLimit / analytics.maxDailyExpense) * 72}
                stroke="var(--error)"
                strokeWidth="0.8"
                strokeDasharray="3 2"
              />
            ) : null}
            {analytics.dailyTotals.map((item, idx) => {
              const barH =
                item.expense > 0
                  ? Math.max(3, (item.expense / analytics.maxDailyExpense) * 72)
                  : 1.5;
              const overLimit =
                dailyLimit !== null && item.expense > dailyLimit;
              return (
                <rect
                  key={item.day}
                  x={idx * 10 + 1.5}
                  y={80 - barH}
                  width={7}
                  height={barH}
                  rx={2}
                  fill={
                    item.expense === 0
                      ? "var(--surface-container)"
                      : overLimit
                        ? "var(--error)"
                        : "var(--primary)"
                  }
                >
                  <title>{`Tgl ${item.day}: ${formatRupiah(item.expense)}`}</title>
                </rect>
              );
            })}
          </svg>
          <div className="flex justify-between font-mono text-[10px] text-on-surface-variant tabular-nums pt-1">
            <span>Tgl 1</span>
            <span>Tgl 15</span>
            <span>Tgl {analytics.dailyTotals.length}</span>
          </div>
        </div>
      </section>

      {/* Category Distribution */}
      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3">
        <h2 className="font-display text-sm font-semibold text-on-surface">
          Komposisi kategori
        </h2>

        {analytics.categories.length === 0 ? (
          <p className="py-4 text-center text-xs text-on-surface-variant">
            Belum ada pengeluaran di bulan ini.
          </p>
        ) : (
          <div className="space-y-3">
            {analytics.categories.map((cat) => {
              const pct =
                analytics.totalExpense > 0
                  ? Math.round((cat.amount / analytics.totalExpense) * 100)
                  : 0;
              return (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-on-surface">
                      {cat.name}{" "}
                      <span className="text-on-surface-variant">
                        ({cat.count})
                      </span>
                    </span>
                    <span className="font-semibold text-on-surface tabular-nums">
                      {formatRupiah(cat.amount)} · {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
