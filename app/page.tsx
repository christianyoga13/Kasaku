import { Suspense } from "react";
import { io } from "next/cache";
import { AppShell } from "@/components/app-shell";
import { DashboardView } from "@/components/dashboard-view";
import { SetupBanner } from "@/components/setup-banner";
import { getAppSessionData } from "@/lib/data";
import { getWIBDateKey, getWIBPeriodMonth } from "@/lib/format";

async function DashboardContent() {
  await io();
  const {
    supabaseReady,
    categories,
    transactions,
    budgets,
    pendingFailedEmailsCount,
  } = await getAppSessionData(250);

  const now = new Date();
  const currentMonth = getWIBPeriodMonth(now);
  const todayKey = getWIBDateKey(now);

  return (
    <AppShell categories={categories} supabaseReady={supabaseReady}>
      {!supabaseReady ? <SetupBanner /> : null}
      <DashboardView
        transactions={transactions}
        budgets={budgets}
        initialMonth={currentMonth}
        todayKey={todayKey}
        pendingFailedEmailsCount={pendingFailedEmailsCount}
      />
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
