import type { ReactNode } from "react";
import { PersistentAppShell } from "@/components/app-shell";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  const supabaseReady = isSupabaseConfigured();

  return (
    <PersistentAppShell initialSupabaseReady={supabaseReady}>
      {children}
    </PersistentAppShell>
  );
}
