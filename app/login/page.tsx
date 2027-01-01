import { LoginForm } from "@/components/login-form";
import { SetupBanner } from "@/components/setup-banner";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function LoginPage() {
  const supabaseReady = isSupabaseConfigured();

  return (
    <div className="min-h-dvh bg-surface text-on-surface flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-sm space-y-6">
        <header className="space-y-1 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Kasaku
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
            Catatan keuangan pribadi
          </h1>
          <p className="text-sm text-on-surface-variant">
            Masuk untuk mencatat pengeluaran, budget, dan sinkronisasi email bank.
          </p>
        </header>

        {!supabaseReady ? <SetupBanner /> : null}
        <LoginForm supabaseReady={supabaseReady} />
      </div>
    </div>
  );
}
