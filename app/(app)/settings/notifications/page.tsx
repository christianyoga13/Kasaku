import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { io } from "next/cache";
import { ShellDataSync } from "@/components/app-shell";
import { PushSettings } from "@/components/push-settings";
import { SetupBanner } from "@/components/setup-banner";
import { getPushSettingsData } from "@/lib/data";

async function NotificationsContent() {
  await io();
  const { supabaseReady, categories, subscriptions } =
    await getPushSettingsData();

  const vapidPublicKey = (
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""
  ).trim();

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
            Notifikasi Web Push
          </h1>
        </div>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      <PushSettings
        subscriptions={subscriptions}
        vapidPublicKey={vapidPublicKey}
        supabaseReady={supabaseReady}
      />
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-9 w-48 rounded-[8px] bg-surface-container" />
          <div className="h-44 rounded-[16px] bg-surface-container-low" />
        </div>
      }
    >
      <NotificationsContent />
    </Suspense>
  );
}
