"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { shiftPeriodMonth } from "@/lib/format";
import type { ActionResult } from "./transactions";

function parsePositiveInt(raw: unknown): number | null {
  const digits = String(raw ?? "").replace(/[^\d]/g, "");
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

function isValidPeriodMonth(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value);
}

export async function upsertDailyLimitAction(
  formData: FormData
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

  const amount = parsePositiveInt(formData.get("amount"));
  if (!amount) {
    return { ok: false, error: "Batas harian harus angka Rupiah lebih dari 0." };
  }

  const { data: existing } = await supabase
    .from("budgets")
    .select("id")
    .eq("user_id", user.id)
    .eq("budget_type", "daily_limit")
    .eq("period_month", "default")
    .maybeSingle();

  const { error } = existing
    ? await supabase
        .from("budgets")
        .update({ amount })
        .eq("id", existing.id)
        .eq("user_id", user.id)
    : await supabase.from("budgets").insert({
        user_id: user.id,
        category_id: null,
        period_month: "default",
        amount,
        budget_type: "daily_limit",
      });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/budgets");
  revalidatePath("/");
  return { ok: true };
}

export async function upsertCategoryBudgetAction(
  formData: FormData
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

  const categoryId = String(formData.get("category_id") ?? "").trim();
  const periodMonth = String(formData.get("period_month") ?? "").trim();
  const amount = parsePositiveInt(formData.get("amount"));

  if (!categoryId || !isValidPeriodMonth(periodMonth)) {
    return { ok: false, error: "Kategori atau periode bulan tidak valid." };
  }
  if (!amount) {
    return { ok: false, error: "Budget harus angka Rupiah lebih dari 0." };
  }

  const { data: ownedCategory } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!ownedCategory) {
    return { ok: false, error: "Kategori tidak valid." };
  }

  const { data: existing } = await supabase
    .from("budgets")
    .select("id")
    .eq("user_id", user.id)
    .eq("category_id", categoryId)
    .eq("period_month", periodMonth)
    .eq("budget_type", "category_monthly")
    .maybeSingle();

  const { error } = existing
    ? await supabase
        .from("budgets")
        .update({ amount })
        .eq("id", existing.id)
        .eq("user_id", user.id)
    : await supabase.from("budgets").insert({
        user_id: user.id,
        category_id: categoryId,
        period_month: periodMonth,
        amount,
        budget_type: "category_monthly",
      });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/budgets");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteBudgetAction(id: string): Promise<ActionResult> {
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
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/budgets");
  revalidatePath("/");
  return { ok: true };
}

export async function copyPreviousMonthBudgetsAction(
  targetMonth: string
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

  if (!isValidPeriodMonth(targetMonth)) {
    return { ok: false, error: "Periode bulan tidak valid." };
  }

  const prevMonth = shiftPeriodMonth(targetMonth, -1);

  const [prevRes, targetRes] = await Promise.all([
    supabase
      .from("budgets")
      .select("category_id, amount")
      .eq("user_id", user.id)
      .eq("budget_type", "category_monthly")
      .eq("period_month", prevMonth),
    supabase
      .from("budgets")
      .select("category_id")
      .eq("user_id", user.id)
      .eq("budget_type", "category_monthly")
      .eq("period_month", targetMonth),
  ]);

  const prevBudgets = prevRes.data ?? [];
  if (prevBudgets.length === 0) {
    return { ok: false, error: "Tidak ada budget di bulan sebelumnya untuk disalin." };
  }

  const existingCategoryIds = new Set(
    (targetRes.data ?? []).map((b) => b.category_id)
  );
  const toInsert = prevBudgets
    .filter((b) => b.category_id && !existingCategoryIds.has(b.category_id))
    .map((b) => ({
      user_id: user.id,
      category_id: b.category_id,
      period_month: targetMonth,
      amount: Number(b.amount),
      budget_type: "category_monthly" as const,
    }));

  if (toInsert.length === 0) {
    return { ok: false, error: "Semua kategori sudah memiliki budget di bulan ini." };
  }

  const { error } = await supabase.from("budgets").insert(toInsert);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/budgets");
  revalidatePath("/");
  return { ok: true };
}
