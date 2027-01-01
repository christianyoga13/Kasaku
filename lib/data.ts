import { filterTransactionsByBanks, getDisabledBankSet } from "@/lib/banks";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type {
  ApiToken,
  BankPreference,
  Budget,
  Category,
  FailedEmail,
  PushSubscriptionRecord,
  Transaction,
} from "@/lib/types";

export interface AppSessionData {
  supabaseReady: boolean;
  userEmail: string | null;
  categories: Category[];
  transactions: Transaction[];
  allTransactions: Transaction[];
  budgets: Budget[];
  bankPreferences: BankPreference[];
  hiddenBanksCount: number;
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
      allTransactions: [],
      budgets: [],
      bankPreferences: [],
      hiddenBanksCount: 0,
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
      allTransactions: [],
      budgets: [],
      bankPreferences: [],
      hiddenBanksCount: 0,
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
      allTransactions: [],
      budgets: [],
      bankPreferences: [],
      hiddenBanksCount: 0,
      pendingFailedEmailsCount: 0,
    };
  }

  const [categoriesRes, transactionsRes, failedRes, budgetsRes, bankPrefsRes] =
    await Promise.all([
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
      supabase
        .from("budgets")
        .select(
          "id, user_id, category_id, period_month, amount, budget_type, created_at, updated_at"
        ),
      supabase
        .from("bank_preferences")
        .select("id, user_id, bank_name, is_enabled, created_at, updated_at")
        .order("bank_name", { ascending: true }),
    ]);

  const rawTx = (transactionsRes.data ?? []) as Array<
    Omit<Transaction, "category"> & {
      category:
        | Pick<Category, "id" | "name" | "type" | "icon">
        | Array<Pick<Category, "id" | "name" | "type" | "icon">>
        | null;
    }
  >;

  const allTransactions: Transaction[] = rawTx.map((tx) => ({
    ...tx,
    amount: Number(tx.amount),
    category: Array.isArray(tx.category) ? (tx.category[0] ?? null) : tx.category,
  }));

  const budgets: Budget[] = budgetsRes.error
    ? []
    : ((budgetsRes.data ?? []) as Budget[]).map((b) => ({
        ...b,
        amount: Number(b.amount),
      }));

  const bankPreferences: BankPreference[] = bankPrefsRes.error
    ? []
    : ((bankPrefsRes.data ?? []) as BankPreference[]);

  const transactions = filterTransactionsByBanks(
    allTransactions,
    bankPreferences
  );
  const hiddenBanksCount = getDisabledBankSet(bankPreferences).size;

  return {
    supabaseReady: true,
    userEmail: user.email ?? null,
    categories: (categoriesRes.data ?? []) as Category[],
    transactions,
    allTransactions,
    budgets,
    bankPreferences,
    hiddenBanksCount,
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

export async function getPushSettingsData(): Promise<{
  supabaseReady: boolean;
  categories: Category[];
  subscriptions: PushSubscriptionRecord[];
}> {
  const session = await getAppSessionData(1);
  if (!session.supabaseReady || !session.userEmail) {
    return {
      supabaseReady: session.supabaseReady,
      categories: session.categories,
      subscriptions: [],
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      supabaseReady: false,
      categories: [],
      subscriptions: [],
    };
  }

  const { data } = await supabase
    .from("push_subscriptions")
    .select("id, endpoint, user_agent, is_active, created_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  return {
    supabaseReady: true,
    categories: session.categories,
    subscriptions: (data ?? []) as PushSubscriptionRecord[],
  };
}
