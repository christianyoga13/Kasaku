import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { AppShell } from "@/components/app-shell";
import { SetupBanner } from "@/components/setup-banner";
import { TransactionList } from "@/components/transaction-list";
import { getAppSessionData } from "@/lib/data";
import { formatRupiah, getWIBDateKey, getWIBPeriodMonth } from "@/lib/format";

async function DashboardContent() {
  await io();
  const { supabaseReady, categories, transactions } =
    await getAppSessionData(30);

  const now = new Date();
  const currentMonth = getWIBPeriodMonth(now);
  const todayKey = getWIBDateKey(now);

  let monthlyIncome = 0;
  let monthlyExpense = 0;
  let todayExpense = 0;
  let needsReviewCount = 0;

  for (const tx of transactions) {
    if (tx.status === "needs_review") {
      needsReviewCount += 1;
    }

    const txMonth = getWIBPeriodMonth(tx.occurred_at);
    const txDate = getWIBDateKey(tx.occurred_at);

    // Transfer is strictly excluded from income and expense totals
    if (tx.type === "income" && txMonth === currentMonth) {
      monthlyIncome += tx.amount;
    } else if (tx.type === "expense" && txMonth === currentMonth) {
      monthlyExpense += tx.amount;
      if (txDate === todayKey) {
        todayExpense += tx.amount;
      }
    }
  }

  const monthlyBalance = monthlyIncome - monthlyExpense;
  const recentTransactions = transactions.slice(0, 6);

  return (
    <AppShell categories={categories} supabaseReady={supabaseReady}>
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-on-surface-variant">Kasaku</p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
            Ringkasan bulan ini
          </h1>
        </div>
        <span className="font-mono text-xs font-medium text-on-surface-variant tabular-nums">
          {currentMonth}
        </span>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      {/* Primary Balance Card */}
      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-5 space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-on-surface-variant">
            Saldo bulan ini
          </p>
          <p className="font-display text-[30px] leading-[36px] font-bold tracking-tight text-primary tabular-nums">
            {formatRupiah(monthlyBalance)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-outline-variant/40">
          <div className="rounded-[12px] bg-surface-container-low p-3 space-y-1">
            <p className="text-xs text-on-surface-variant">
              Pengeluaran hari ini
            </p>
            <p className="font-display text-base font-semibold text-on-surface tabular-nums">
              {formatRupiah(todayExpense)}
            </p>
            <p className="text-xs text-on-surface-variant tabular-nums">
              Bulan ini {formatRupiah(monthlyExpense)}
            </p>
          </div>
          <div className="rounded-[12px] bg-surface-container-low p-3 space-y-1">
            <p className="text-xs text-on-surface-variant">
              Pemasukan bulan ini
            </p>
            <p className="font-display text-base font-semibold text-success tabular-nums">
              {formatRupiah(monthlyIncome)}
            </p>
            <p className="text-xs text-on-surface-variant">
              Transfer tidak dihitung
            </p>
          </div>
        </div>
      </section>

      {/* Needs Review Indicator */}
      {needsReviewCount > 0 ? (
        <section className="rounded-[12px] border border-warning/30 bg-warning-container px-4 py-3 flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-on-warning-container">
              Perlu dicek
            </p>
            <p className="text-xs text-on-warning-container/80">
              Ada transaksi otomatis yang butuh konfirmasi kategori.
            </p>
          </div>
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-warning px-2 text-xs font-semibold text-on-warning tabular-nums">
            {needsReviewCount}
          </span>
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
          transactions={recentTransactions}
          emptyMessage="Belum ada transaksi. Tekan tombol + di bawah untuk mulai mencatat."
        />
      </section>
    </AppShell>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-surface px-4 pt-6">
          <div className="mx-auto max-w-md space-y-4 animate-pulse">
            <div className="h-8 w-48 rounded-[8px] bg-surface-container" />
            <div className="h-44 rounded-[16px] bg-surface-container-low" />
            <div className="h-52 rounded-[16px] bg-surface-container-low" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
