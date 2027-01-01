import { Suspense } from "react";
import { io } from "next/cache";
import { ShellDataSync } from "@/components/app-shell";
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
    <div className="kasaku-page-enter space-y-6">
      <ShellDataSync categories={categories} supabaseReady={supabaseReady} />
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
    </div>
  );
}

export default function BudgetsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-8 w-52 rounded-[8px] bg-surface-container" />
          <div className="h-32 rounded-[16px] bg-surface-container-low" />
          <div className="h-44 rounded-[16px] bg-surface-container-low" />
        </div>
      }
    >
      <BudgetsContent />
    </Suspense>
  );
}
