import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { SetupBanner } from "@/components/setup-banner";
import { TransactionList } from "@/components/transaction-list";
import { getAppSessionData } from "@/lib/data";

async function TransactionsContent() {
  const { supabaseReady, categories, transactions } =
    await getAppSessionData(100);

  return (
    <AppShell categories={categories} supabaseReady={supabaseReady}>
      <header className="space-y-1">
        <p className="text-xs font-medium text-on-surface-variant">Riwayat</p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
          Semua transaksi
        </h1>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      <TransactionList
        transactions={transactions}
        emptyMessage="Belum ada transaksi. Tekan tombol + di navigasi bawah untuk mencatat."
      />
    </AppShell>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-surface px-4 pt-6">
          <div className="mx-auto max-w-md space-y-4 animate-pulse">
            <div className="h-8 w-44 rounded-[8px] bg-surface-container" />
            <div className="h-64 rounded-[16px] bg-surface-container-low" />
          </div>
        </div>
      }
    >
      <TransactionsContent />
    </Suspense>
  );
}
