"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ApiTokenScope } from "@/lib/types";

const VALID_SCOPES: ApiTokenScope[] = ["ingest", "summary", "quick_add"];

export interface CreateTokenResult {
  ok: boolean;
  token?: string;
  error?: string;
}

export async function createApiTokenAction(
  formData: FormData
): Promise<CreateTokenResult> {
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

  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const scope = String(formData.get("scope") ?? "ingest") as ApiTokenScope;

  if (!name) {
    return { ok: false, error: "Nama token wajib diisi." };
  }
  if (!VALID_SCOPES.includes(scope)) {
    return { ok: false, error: "Scope token tidak valid." };
  }

  const rawToken = `ksk_${randomBytes(32).toString("hex")}`;
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");

  const { error } = await supabase.from("api_tokens").insert({
    user_id: user.id,
    name,
    token_hash: tokenHash,
    scope,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings/tokens");
  return { ok: true, token: rawToken };
}

export async function revokeApiTokenAction(
  id: string
): Promise<{ ok: boolean; error?: string }> {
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
    .from("api_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/settings/tokens");
  return { ok: true };
}
