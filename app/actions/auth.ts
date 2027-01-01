"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface AuthActionState {
  error?: string;
  message?: string;
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email dan kata sandi wajib diisi." };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      error:
        "Supabase belum dikonfigurasi. Lengkapi .env.local terlebih dahulu.",
    };
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: error.message };
  }

  redirect("/");
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || password.length < 6) {
    return { error: "Gunakan email valid dan kata sandi minimal 6 karakter." };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      error:
        "Supabase belum dikonfigurasi. Lengkapi .env.local terlebih dahulu.",
    };
  }

  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    return { error: error.message };
  }

  if (data.session) {
    await supabase.rpc("seed_default_categories");
    redirect("/");
  }

  return {
    message:
      "Akun dibuat. Cek email untuk konfirmasi lalu masuk menggunakan akun tersebut.",
  };
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect("/login");
}
