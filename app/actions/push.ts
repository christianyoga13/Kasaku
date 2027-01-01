"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ActionResult } from "./transactions";

export async function savePushSubscriptionAction(payload: {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
}): Promise<ActionResult> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Sesi habis. Silakan masuk kembali." };
  }

  const endpoint = payload.endpoint.trim();
  const p256dh = payload.p256dh.trim();
  const auth = payload.auth.trim();
  if (!endpoint.startsWith("https://") || !p256dh || !auth) {
    return { ok: false, error: "Data langganan Web Push tidak valid." };
  }

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint,
      p256dh,
      auth,
      user_agent: (payload.userAgent ?? "").slice(0, 200) || null,
      is_active: true,
    },
    { onConflict: "endpoint" }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings/notifications");
  return { ok: true };
}

export async function removePushSubscriptionAction(
  endpoint: string
): Promise<ActionResult> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Sesi habis. Silakan masuk kembali." };
  }

  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings/notifications");
  return { ok: true };
}
