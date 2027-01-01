import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { ApiToken, Category, FailedEmail, Transaction } from "@/lib/types";

export interface AppSessionData {
  supabaseReady: boolean;
  userEmail: string | null;
  categories: Category[];
  transactions: Transaction[];
  pendingFailedEmailsCount: number;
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
      pendingFailedEmailsCount: 0,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      supabaseReady: false,
      userEmail: null,
      categories: [],
      transactions: [],
      pendingFailedEmailsCount: 0,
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
      pendingFailedEmailsCount: 0,
    };
  }

  const [categoriesRes, transactionsRes, failedRes] = await Promise.all([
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
    supabase
      .from("failed_emails")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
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
    pendingFailedEmailsCount: failedRes.error ? 0 : (failedRes.count ?? 0),
  };
}

export async function getReviewQueueData(): Promise<{
  supabaseReady: boolean;
  categories: Category[];
  needsReviewTransactions: Transaction[];
  failedEmails: FailedEmail[];
}> {
  const session = await getAppSessionData(200);
  if (!session.supabaseReady || !session.userEmail) {
    return {
      supabaseReady: session.supabaseReady,
      categories: session.categories,
      needsReviewTransactions: [],
      failedEmails: [],
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      supabaseReady: false,
      categories: [],
      needsReviewTransactions: [],
      failedEmails: [],
    };
  }

  const { data: failedData } = await supabase
    .from("failed_emails")
    .select(
      "id, user_id, email_id, sender, subject, body_snippet, error_reason, status, received_at, created_at"
    )
    .eq("status", "pending")
    .order("received_at", { ascending: false })
    .limit(50);

  return {
    supabaseReady: true,
    categories: session.categories,
    needsReviewTransactions: session.transactions.filter(
      (tx) => tx.status === "needs_review"
    ),
    failedEmails: (failedData ?? []) as FailedEmail[],
  };
}

export async function getApiTokensData(): Promise<{
  supabaseReady: boolean;
  categories: Category[];
  tokens: ApiToken[];
}> {
  const session = await getAppSessionData(1);
  if (!session.supabaseReady || !session.userEmail) {
    return {
      supabaseReady: session.supabaseReady,
      categories: session.categories,
      tokens: [],
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      supabaseReady: false,
      categories: [],
      tokens: [],
    };
  }

  const { data } = await supabase
    .from("api_tokens")
    .select("id, user_id, name, scope, last_used_at, revoked_at, created_at")
    .order("created_at", { ascending: false });

  return {
    supabaseReady: true,
    categories: session.categories,
    tokens: (data ?? []) as ApiToken[],
  };
}
