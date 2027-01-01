"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { CategoryType } from "@/lib/types";
import type { ActionResult } from "./transactions";

const VALID_CATEGORY_TYPES: CategoryType[] = ["expense", "income"];

export async function createCategoryAction(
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

  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const type = String(formData.get("type") ?? "expense") as CategoryType;

  if (!name) {
    return { ok: false, error: "Nama kategori wajib diisi." };
  }
  if (!VALID_CATEGORY_TYPES.includes(type)) {
    return { ok: false, error: "Tipe kategori tidak valid." };
  }

  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    name,
    type,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Nama kategori sudah ada." };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings/categories");
  revalidatePath("/");
  revalidatePath("/transactions");
  return { ok: true };
}

export async function updateCategoryAction(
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
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const type = String(formData.get("type") ?? "expense") as CategoryType;

  if (!id || !name) {
    return { ok: false, error: "Data kategori tidak lengkap." };
  }
  if (!VALID_CATEGORY_TYPES.includes(type)) {
    return { ok: false, error: "Tipe kategori tidak valid." };
  }

  const { error } = await supabase
    .from("categories")
    .update({ name, type })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Nama kategori sudah ada." };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings/categories");
  revalidatePath("/");
  revalidatePath("/transactions");
  return { ok: true };
}

export async function toggleArchiveCategoryAction(
  id: string,
  isArchived: boolean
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
    .from("categories")
    .update({ is_archived: isArchived })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings/categories");
  revalidatePath("/");
  return { ok: true };
}

export async function seedDefaultCategoriesAction(): Promise<ActionResult> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const { error } = await supabase.rpc("seed_default_categories");
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings/categories");
  revalidatePath("/");
  return { ok: true };
}
