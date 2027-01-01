import { Suspense } from "react";
import Link from "next/link";
import {
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  Inbox,
  KeyRound,
  LogOut,
  Smartphone,
  Tag,
} from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { ShellDataSync } from "@/components/app-shell";
import { SetupBanner } from "@/components/setup-banner";
import { getAppSessionData } from "@/lib/data";

async function SettingsContent() {
  const {
    supabaseReady,
    userEmail,
    categories,
    hiddenBanksCount,
    pendingFailedEmailsCount,
  } = await getAppSessionData(1);

  return (
    <div className="kasaku-page-enter space-y-6">
      <ShellDataSync categories={categories} supabaseReady={supabaseReady} />
      <header className="space-y-1">
        <p className="text-xs font-medium text-on-surface-variant">Akun</p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
          Pengaturan
        </h1>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest divide-y divide-outline-variant/40 overflow-hidden">
        <Link
          href="/reports"
          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-100 ease-out hover:bg-surface-container-low"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <BarChart3 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-on-surface">
                Rekap &amp; Export CSV
              </p>
              <p className="text-xs text-on-surface-variant">
                Rekap mingguan, grafik tren harian, dan unduh CSV
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-on-surface-variant" />
        </Link>

        <Link
          href="/settings/banks"
          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-100 ease-out hover:bg-surface-container-low"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Building2 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-on-surface">Sumber Bank</p>
              <p className="text-xs text-on-surface-variant">
                Pilih bank &amp; e-wallet yang ingin ditampilkan
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hiddenBanksCount > 0 ? (
              <span className="rounded-full bg-surface-variant px-2 py-0.5 text-[11px] font-semibold text-on-surface tabular-nums">
                {hiddenBanksCount} disembunyikan
              </span>
            ) : null}
            <ChevronRight className="h-4 w-4 text-on-surface-variant" />
          </div>
        </Link>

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

        <Link
          href="/review"
          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-100 ease-out hover:bg-surface-container-low"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-warning-container text-on-warning-container">
              <Inbox className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-on-surface">Perlu dicek</p>
              <p className="text-xs text-on-surface-variant">
                Konfirmasi transaksi email &amp; antrean gagal terbaca
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {pendingFailedEmailsCount > 0 ? (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning px-1.5 text-[11px] font-semibold text-on-warning tabular-nums">
                {pendingFailedEmailsCount}
              </span>
            ) : null}
            <ChevronRight className="h-4 w-4 text-on-surface-variant" />
          </div>
        </Link>

        <Link
          href="/settings/notifications"
          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-100 ease-out hover:bg-surface-container-low"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Bell className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-on-surface">
                Notifikasi Web Push
              </p>
              <p className="text-xs text-on-surface-variant">
                Peringatan budget 80%, batas harian &amp; pemasukan di iPhone
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-on-surface-variant" />
        </Link>

        <Link
          href="/settings/integrations"
          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-100 ease-out hover:bg-surface-container-low"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Smartphone className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-on-surface">
                Widget &amp; Integrasi iOS
              </p>
              <p className="text-xs text-on-surface-variant">
                Endpoint Scriptable, Shortcut &apos;Catat&apos; &amp; Apps Script
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-on-surface-variant" />
        </Link>

        <Link
          href="/settings/tokens"
          className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-100 ease-out hover:bg-surface-container-low"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-on-surface">Token API</p>
              <p className="text-xs text-on-surface-variant">
                Token rahasia untuk Apps Script, Scriptable &amp; Shortcut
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
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-8 w-36 rounded-[8px] bg-surface-container" />
          <div className="h-72 rounded-[16px] bg-surface-container-low" />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
