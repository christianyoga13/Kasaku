import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, LogOut, Tag } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { AppShell } from "@/components/app-shell";
import { SetupBanner } from "@/components/setup-banner";
import { getAppSessionData } from "@/lib/data";

async function SettingsContent() {
  const { supabaseReady, userEmail, categories } = await getAppSessionData(1);

  return (
    <AppShell categories={categories} supabaseReady={supabaseReady}>
      <header className="space-y-1">
        <p className="text-xs font-medium text-on-surface-variant">Akun</p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
          Pengaturan
        </h1>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest divide-y divide-outline-variant/40 overflow-hidden">
        <Link
          href="/settings/categories"
          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-100 ease-out hover:bg-surface-container-low"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Tag className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-on-surface">Kategori</p>
              <p className="text-xs text-on-surface-variant">
                Kelola kategori pengeluaran &amp; pemasukan
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-on-surface-variant" />
        </Link>
      </section>

      {userEmail ? (
        <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-on-surface-variant">Masuk sebagai</p>
            <p className="truncate text-sm font-medium text-on-surface">
              {userEmail}
            </p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant px-3.5 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-low"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </form>
        </section>
      ) : null}
    </AppShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-surface" />}>
      <SettingsContent />
    </Suspense>
  );
}
