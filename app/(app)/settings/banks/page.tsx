import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { io } from "next/cache";
import { ShellDataSync } from "@/components/app-shell";
import { BanksManager } from "@/components/banks-manager";
import { SetupBanner } from "@/components/setup-banner";
import { getAppSessionData } from "@/lib/data";

async function BanksContent() {
  await io();
  const { supabaseReady, categories, allTransactions, bankPreferences } =
    await getAppSessionData(500);

  return (
    <div className="kasaku-page-enter space-y-6">
      <ShellDataSync categories={categories} supabaseReady={supabaseReady} />
      <header className="flex items-center gap-3">
        <Link
          href="/settings"
          aria-label="Kembali ke pengaturan"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-xs font-medium text-on-surface-variant">
            Pengaturan
          </p>
          <h1 className="font-display text-xl font-bold tracking-tight text-on-surface">
            Sumber Bank
          </h1>
        </div>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      <BanksManager
        allTransactions={allTransactions}
        bankPreferences={bankPreferences}
        supabaseReady={supabaseReady}
      />
    </div>
  );
}

export default function BanksPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-9 w-40 rounded-[8px] bg-surface-container" />
          <div className="h-64 rounded-[16px] bg-surface-container-low" />
        </div>
      }
    >
      <BanksContent />
    </Suspense>
  );
}
