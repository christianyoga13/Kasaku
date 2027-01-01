import { Suspense } from "react";
import { io } from "next/cache";
import { AppShell } from "@/components/app-shell";
import { SetupBanner } from "@/components/setup-banner";
import { TransactionsExplorer } from "@/components/transactions-explorer";
import { getAppSessionData } from "@/lib/data";
import { getWIBPeriodMonth } from "@/lib/format";

async function TransactionsContent() {
  await io();
  const { supabaseReady, categories, transactions } =
    await getAppSessionData(300);

  const currentMonth = getWIBPeriodMonth(new Date());

  return (
    <AppShell categories={categories} supabaseReady={supabaseReady}>
      <header className="space-y-1">
        <p className="text-xs font-medium text-on-surface-variant">Riwayat</p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
          Transaksi
        </h1>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      <TransactionsExplorer
        transactions={transactions}
        categories={categories}
        initialMonth={currentMonth}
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
