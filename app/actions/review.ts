"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { TransactionType } from "@/lib/types";
import type { ActionResult } from "./transactions";

const VALID_TYPES: TransactionType[] = ["expense", "income", "transfer"];

export async function confirmReviewTransactionAction(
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

  const id = String(formData.get("id") ?? "").trim();
  const type = String(formData.get("type") ?? "expense") as TransactionType;
  const rawCategoryId = String(formData.get("category_id") ?? "").trim();
  const merchant = String(formData.get("merchant") ?? "").trim().slice(0, 120);
  const saveRule = formData.get("save_rule") === "on";

  if (!id || !VALID_TYPES.includes(type)) {
    return { ok: false, error: "Data transaksi tidak valid." };
  }

  const categoryId = type === "transfer" || !rawCategoryId ? null : rawCategoryId;
  if (categoryId) {
    const { data: ownedCategory } = await supabase
      .from("categories")
      .select("id")
      .eq("id", categoryId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ownedCategory) {
      return { ok: false, error: "Kategori tidak valid." };
    }
  }

  const { error } = await supabase
    .from("transactions")
    .update({
      type,
      category_id: categoryId,
      merchant: merchant || (type === "transfer" ? "Transfer" : "Transaksi"),
      status: "confirmed",
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  // Optionally save merchant rule for future auto-categorization
  if (saveRule && merchant && categoryId) {
    await supabase.from("merchant_rules").insert({
      user_id: user.id,
      pattern: merchant,
      match_type: "contains",
      category_id: categoryId,
      force_tx_type: type === "transfer" ? "transfer" : null,
      priority: 50,
    });
  }

  revalidatePath("/review");
  revalidatePath("/");
  revalidatePath("/transactions");
  return { ok: true };
}

export async function markTransactionAsTransferAction(
  id: string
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
    .from("transactions")
    .update({
      type: "transfer",
      category_id: null,
      status: "confirmed",
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/review");
  revalidatePath("/");
  revalidatePath("/transactions");
  return { ok: true };
}

export async function resolveFailedEmailAction(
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

  const failedEmailId = String(formData.get("failed_email_id") ?? "").trim();
  const type = String(formData.get("type") ?? "expense") as TransactionType;
  const amountDigits = String(formData.get("amount") ?? "").replace(/[^\d]/g, "");
  const amount = Number.parseInt(amountDigits, 10);
  const rawCategoryId = String(formData.get("category_id") ?? "").trim();
  const merchant = String(formData.get("merchant") ?? "").trim().slice(0, 120);

  if (!failedEmailId || !VALID_TYPES.includes(type)) {
    return { ok: false, error: "Data tidak valid." };
  }
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return { ok: false, error: "Nominal harus berupa integer Rupiah > 0." };
  }

  const { data: failedEmail } = await supabase
    .from("failed_emails")
    .select("id, email_id, received_at")
    .eq("id", failedEmailId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!failedEmail) {
    return { ok: false, error: "Email tidak ditemukan." };
  }

  const categoryId = type === "transfer" || !rawCategoryId ? null : rawCategoryId;
  if (categoryId) {
    const { data: ownedCategory } = await supabase
      .from("categories")
      .select("id")
      .eq("id", categoryId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ownedCategory) {
      return { ok: false, error: "Kategori tidak valid." };
    }
  }

  const { error: txErr } = await supabase.from("transactions").insert({
    user_id: user.id,
    type,
    amount,
    category_id: categoryId,
    merchant: merchant || (type === "transfer" ? "Transfer" : "Transaksi Email"),
    source: "email",
    status: "confirmed",
    occurred_at: failedEmail.received_at,
    email_id: failedEmail.email_id,
    failed_email_id: failedEmail.id,
  });

  if (txErr && txErr.code !== "23505") {
    return { ok: false, error: txErr.message };
  }

  await supabase
    .from("failed_emails")
    .update({ status: "resolved" })
    .eq("id", failedEmail.id)
    .eq("user_id", user.id);

  revalidatePath("/review");
  revalidatePath("/");
  revalidatePath("/transactions");
  return { ok: true };
}

export async function ignoreFailedEmailAction(id: string): Promise<ActionResult> {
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
    .from("failed_emails")
    .update({ status: "ignored" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/review");
  revalidatePath("/");
  return { ok: true };
}
