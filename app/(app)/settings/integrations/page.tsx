import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Mail, Smartphone, Zap } from "lucide-react";
import { io } from "next/cache";
import { ShellDataSync } from "@/components/app-shell";
import { getAppSessionData } from "@/lib/data";
import { getSupabaseEnv } from "@/lib/supabase/env";

async function IntegrationsContent() {
  await io();
  const { supabaseReady, categories } = await getAppSessionData(1);
  const env = getSupabaseEnv();
  const baseUrl = env?.url ?? "https://<project-ref>.supabase.co";

  const endpoints = [
    {
      title: "Google Apps Script (Email Bank)",
      scope: "ingest",
      method: "POST",
      url: `${baseUrl}/functions/v1/ingest`,
      desc: "Polling Gmail tiap 5 menit (BNI wondr, Bank Jago, BCA, dll.) & keep-alive harian via GET /functions/v1/health.",
      icon: Mail,
    },
    {
      title: "Widget iOS (Scriptable)",
      scope: "summary",
      method: "GET",
      url: `${baseUrl}/functions/v1/summary`,
      desc: "Menampilkan pengeluaran hari ini, sisa budget bulan ini, dan pemasukan di Home Screen & Lock Screen iPhone.",
      icon: Smartphone,
    },
    {
      title: "Apple Shortcut 'Catat'",
      scope: "quick_add",
      method: "POST",
      url: `${baseUrl}/functions/v1/quick-add`,
      desc: "Input cepat < 10 detik untuk tunai, QRIS tanpa email, dan pemasukan dari Action Button / Back Tap.",
      icon: Zap,
    },
  ];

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
            Widget &amp; Integrasi iOS
          </h1>
        </div>
      </header>

      <div className="space-y-3">
        {endpoints.map(({ title, scope, method, url, desc, icon: Icon }) => (
          <section
            key={scope}
            className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-semibold text-on-surface">
                  {title}
                </h2>
              </div>
              <span className="rounded-full bg-surface-container px-2.5 py-0.5 font-mono text-[10px] font-semibold text-on-surface-variant">
                scope: {scope}
              </span>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed">
              {desc}
            </p>

            <div className="rounded-[10px] bg-surface-container-low px-3 py-2 font-mono text-[11px] text-on-surface break-all">
              <span className="font-semibold text-primary">{method}</span> {url}
            </div>
          </section>
        ))}
      </div>

      <Link
        href="/settings/tokens"
        className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-xs font-semibold text-on-primary hover:bg-primary-container"
      >
        <KeyRound className="h-4 w-4" />
        <span>Kelola Token API</span>
      </Link>
    </div>
  );
}

export default function IntegrationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-9 w-48 rounded-[8px] bg-surface-container" />
          <div className="h-44 rounded-[16px] bg-surface-container-low" />
        </div>
      }
    >
      <IntegrationsContent />
    </Suspense>
  );
}
