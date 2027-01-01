import { AlertTriangle } from "lucide-react";

export function SetupBanner() {
  return (
    <section className="rounded-[12px] border border-warning/30 bg-warning-container px-4 py-3 space-y-1.5">
      <div className="flex items-center gap-2 text-on-warning-container">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <p className="text-sm font-semibold">Supabase belum terhubung</p>
      </div>
      <p className="text-xs text-on-warning-container/85 leading-relaxed">
        Salin <code className="font-mono">.env.example</code> menjadi{" "}
        <code className="font-mono">.env.local</code>, isi{" "}
        <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> &amp;{" "}
        <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, lalu
        jalankan migrasi{" "}
        <code className="font-mono">0001_core_tables.sql</code> di Supabase SQL
        Editor.
      </p>
    </section>
  );
}
