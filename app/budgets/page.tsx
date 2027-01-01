import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { getAppSessionData } from "@/lib/data";

async function BudgetsContent() {
  const { supabaseReady, categories } = await getAppSessionData(1);

  return (
    <AppShell categories={categories} supabaseReady={supabaseReady}>
      <header className="space-y-1">
        <p className="text-xs font-medium text-on-surface-variant">Kontrol</p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
          Budget &amp; batas harian
        </h1>
      </header>

      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-5 space-y-2">
        <p className="text-sm font-semibold text-on-surface">
          Disiapkan untuk Sprint 4
        </p>
        <p className="text-xs text-on-surface-variant leading-relaxed">
          Pengaturan budget bulanan per kategori, batas harian global, dan
          notifikasi Web Push (80% &amp; terlewati) akan aktif di Sprint 4.
        </p>
      </section>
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
