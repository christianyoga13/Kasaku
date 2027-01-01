"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { TransactionType } from "@/lib/types";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

const VALID_TYPES: TransactionType[] = ["expense", "income", "transfer"];

function parseIntegerAmount(raw: unknown): number | null {
  const digitsOnly = String(raw ?? "").replace(/[^\d]/g, "");
  if (!digitsOnly) return null;
  const parsed = Number.parseInt(digitsOnly, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

function parseOccurredAt(raw: unknown): string {
  const value = String(raw ?? "").trim();
  if (!value) return new Date().toISOString();
  // Treat naive datetime-local values as Asia/Jakarta (+07:00)
  const hasOffset = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
  const isoCandidate = hasOffset ? value : `${value}:00+07:00`;
  const date = new Date(isoCandidate);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

export async function createTransactionAction(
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

  const type = String(formData.get("type") ?? "expense") as TransactionType;
  if (!VALID_TYPES.includes(type)) {
    return { ok: false, error: "Tipe transaksi tidak valid." };
  }

  const amount = parseIntegerAmount(formData.get("amount"));
  if (!amount) {
    return { ok: false, error: "Nominal harus berupa angka Rupiah lebih dari 0." };
  }

  const rawCategoryId = String(formData.get("category_id") ?? "").trim();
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

  const merchant = String(formData.get("merchant") ?? "").trim().slice(0, 120);
  const note = String(formData.get("note") ?? "").trim().slice(0, 500) || null;
  const occurredAt = parseOccurredAt(formData.get("occurred_at"));

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    type,
    amount,
    category_id: categoryId,
    merchant: merchant || (type === "transfer" ? "Transfer" : "Transaksi"),
    note,
    source: "manual",
    status: "confirmed",
    occurred_at: occurredAt,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  return { ok: true };
}

export async function updateTransactionAction(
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
  if (!id) {
    return { ok: false, error: "ID transaksi tidak ditemukan." };
  }

  const type = String(formData.get("type") ?? "expense") as TransactionType;
  if (!VALID_TYPES.includes(type)) {
    return { ok: false, error: "Tipe transaksi tidak valid." };
  }

  const amount = parseIntegerAmount(formData.get("amount"));
  if (!amount) {
    return { ok: false, error: "Nominal harus berupa angka Rupiah lebih dari 0." };
  }

  const rawCategoryId = String(formData.get("category_id") ?? "").trim();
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

  const merchant = String(formData.get("merchant") ?? "").trim().slice(0, 120);
  const note = String(formData.get("note") ?? "").trim().slice(0, 500) || null;
  const occurredAt = parseOccurredAt(formData.get("occurred_at"));

  const { error } = await supabase
    .from("transactions")
    .update({
      type,
      amount,
      category_id: categoryId,
      merchant: merchant || (type === "transfer" ? "Transfer" : "Transaksi"),
      note,
      occurred_at: occurredAt,
      status: "confirmed",
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  return { ok: true };
}

export async function deleteTransactionAction(id: string): Promise<ActionResult> {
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
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  return { ok: true };
}
