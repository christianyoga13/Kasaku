"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ActionResult } from "./transactions";

function revalidateAllViews() {
  revalidatePath("/settings/banks");
  revalidatePath("/settings");
  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/reports");
}

export async function toggleBankPreferenceAction(
  bankName: string,
  isEnabled: boolean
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

  const cleanName = bankName.trim().slice(0, 80);
  if (!cleanName) {
    return { ok: false, error: "Nama bank tidak valid." };
  }

  const { data: existing } = await supabase
    .from("bank_preferences")
    .select("id")
    .eq("user_id", user.id)
    .ilike("bank_name", cleanName)
    .maybeSingle();

  const { error } = existing
    ? await supabase
        .from("bank_preferences")
        .update({ is_enabled: isEnabled })
        .eq("id", existing.id)
        .eq("user_id", user.id)
    : await supabase.from("bank_preferences").insert({
        user_id: user.id,
        bank_name: cleanName,
        is_enabled: isEnabled,
      });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateAllViews();
  return { ok: true };
}

export async function enableAllBanksAction(): Promise<ActionResult> {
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
    .from("bank_preferences")
    .update({ is_enabled: true })
    .eq("user_id", user.id)
    .eq("is_enabled", false);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateAllViews();
  return { ok: true };
}
