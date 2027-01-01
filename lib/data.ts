import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Category, Transaction } from "@/lib/types";

export interface AppSessionData {
  supabaseReady: boolean;
  userEmail: string | null;
  categories: Category[];
  transactions: Transaction[];
}

export async function getAppSessionData(
  limit = 50
): Promise<AppSessionData> {
  if (!isSupabaseConfigured()) {
    return {
      supabaseReady: false,
      userEmail: null,
      categories: [],
      transactions: [],
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      supabaseReady: false,
      userEmail: null,
      categories: [],
      transactions: [],
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabaseReady: true,
      userEmail: null,
      categories: [],
      transactions: [],
    };
  }

  const [categoriesRes, transactionsRes] = await Promise.all([
    supabase
      .from("categories")
      .select("id, user_id, name, type, icon, color, is_archived, created_at")
      .order("type", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("transactions")
      .select(
        "id, user_id, type, amount, category_id, merchant, note, source, status, occurred_at, email_id, bank_name, created_at, updated_at, category:categories(id, name, type, icon)"
      )
      .order("occurred_at", { ascending: false })
      .limit(limit),
  ]);

  const rawTx = (transactionsRes.data ?? []) as Array<
    Omit<Transaction, "category"> & {
      category:
        | Pick<Category, "id" | "name" | "type" | "icon">
        | Array<Pick<Category, "id" | "name" | "type" | "icon">>
        | null;
    }
  >;

  const transactions: Transaction[] = rawTx.map((tx) => ({
    ...tx,
    amount: Number(tx.amount),
    category: Array.isArray(tx.category) ? (tx.category[0] ?? null) : tx.category,
  }));

  return {
    supabaseReady: true,
    userEmail: user.email ?? null,
    categories: (categoriesRes.data ?? []) as Category[],
    transactions,
  };
}
