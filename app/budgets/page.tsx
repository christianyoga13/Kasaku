import { Suspense } from "react";
import { io } from "next/cache";
import { AppShell } from "@/components/app-shell";
import { BudgetsManager } from "@/components/budgets-manager";
import { SetupBanner } from "@/components/setup-banner";
import { getAppSessionData } from "@/lib/data";
import { getWIBDateKey, getWIBPeriodMonth } from "@/lib/format";

async function BudgetsContent() {
  await io();
  const { supabaseReady, categories, budgets, transactions } =
    await getAppSessionData(300);

  const now = new Date();
  const currentMonth = getWIBPeriodMonth(now);
  const todayKey = getWIBDateKey(now);

  return (
    <AppShell categories={categories} supabaseReady={supabaseReady}>
      <header className="space-y-1">
        <p className="text-xs font-medium text-on-surface-variant">Kontrol</p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
          Budget &amp; batas harian
        </h1>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      <BudgetsManager
        categories={categories}
        budgets={budgets}
        transactions={transactions}
        initialMonth={currentMonth}
        todayKey={todayKey}
        supabaseReady={supabaseReady}
      />
    </AppShell>
  );
}

export default function BudgetsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-surface" />}>
      <BudgetsContent />
    </Suspense>
  );
}
