import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { io } from "next/cache";
import { AnalyticsView } from "@/components/analytics-view";
import { ShellDataSync } from "@/components/app-shell";
import { SetupBanner } from "@/components/setup-banner";
import { getAppSessionData } from "@/lib/data";
import { getWIBPeriodMonth } from "@/lib/format";

async function ReportsContent() {
  await io();
  const { supabaseReady, categories, transactions, budgets } =
    await getAppSessionData(500);

  const currentMonth = getWIBPeriodMonth(new Date());

  return (
    <div className="kasaku-page-enter space-y-6">
      <ShellDataSync categories={categories} supabaseReady={supabaseReady} />
      <header className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Kembali ke ringkasan"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-xs font-medium text-on-surface-variant">Analitik</p>
          <h1 className="font-display text-xl font-bold tracking-tight text-on-surface">
            Rekap &amp; Export CSV
          </h1>
        </div>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      <AnalyticsView
        transactions={transactions}
        budgets={budgets}
        initialMonth={currentMonth}
      />
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-9 w-48 rounded-[8px] bg-surface-container" />
          <div className="h-40 rounded-[16px] bg-surface-container-low" />
        </div>
      }
    >
      <ReportsContent />
    </Suspense>
  );
}
