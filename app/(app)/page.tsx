import { Suspense } from "react";
import { io } from "next/cache";
import { ShellDataSync } from "@/components/app-shell";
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
    hiddenBanksCount,
    pendingFailedEmailsCount,
  } = await getAppSessionData(1000);

  const now = new Date();
  const currentMonth = getWIBPeriodMonth(now);
  const todayKey = getWIBDateKey(now);

  return (
    <div className="kasaku-page-enter space-y-6">
      <ShellDataSync categories={categories} supabaseReady={supabaseReady} />
      {!supabaseReady ? <SetupBanner /> : null}
      <DashboardView
        transactions={transactions}
        budgets={budgets}
        initialMonth={currentMonth}
        todayKey={todayKey}
        hiddenBanksCount={hiddenBanksCount}
        pendingFailedEmailsCount={pendingFailedEmailsCount}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-8 w-44 rounded-[8px] bg-surface-container" />
          <div className="h-44 rounded-[16px] bg-surface-container-low" />
          <div className="h-52 rounded-[16px] bg-surface-container-low" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
