export type TransactionType = "expense" | "income" | "transfer";
export type CategoryType = "expense" | "income";
export type TransactionSource = "email" | "manual" | "shortcut";
export type TransactionStatus = "confirmed" | "needs_review";
export type FailedEmailStatus = "pending" | "resolved" | "ignored";
export type ApiTokenScope = "ingest" | "summary" | "quick_add";

export interface FailedEmail {
  id: string;
  user_id: string;
  email_id: string;
  sender: string;
  subject: string;
  body_snippet: string;
  error_reason: string;
  status: FailedEmailStatus;
  received_at: string;
  created_at: string;
}

export interface ApiToken {
  id: string;
  user_id: string;
  name: string;
  scope: ApiTokenScope;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export type BudgetType = "category_monthly" | "daily_limit";

export interface Budget {
  id: string;
  user_id: string;
  category_id: string | null;
  period_month: string;
  amount: number; // Integer Rupiah
  budget_type: BudgetType;
  created_at: string;
  updated_at: string;
}

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  user_agent: string | null;
  is_active: boolean;
  created_at: string;
}

export interface BankPreference {
  id: string;
  user_id: string;
  bank_name: string;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: CategoryType;
  icon: string | null;
  color: string | null;
  is_archived: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number; // Integer Rupiah
  category_id: string | null;
  merchant: string;
  note: string | null;
  source: TransactionSource;
  status: TransactionStatus;
  occurred_at: string;
  email_id: string | null;
  bank_name: string | null;
  created_at: string;
  updated_at: string;
  category?: Pick<Category, "id" | "name" | "type" | "icon"> | null;
}

export const DEFAULT_CATEGORIES_SEED: Array<{
  name: string;
  type: CategoryType;
  icon: string;
}> = [
  { name: "Makan", type: "expense", icon: "utensils" },
  { name: "Transport", type: "expense", icon: "car" },
  { name: "Belanja", type: "expense", icon: "shopping-bag" },
  { name: "Tagihan", type: "expense", icon: "receipt" },
  { name: "Hiburan", type: "expense", icon: "sparkles" },
  { name: "Kesehatan", type: "expense", icon: "heart-pulse" },
  { name: "Lainnya", type: "expense", icon: "circle-dot" },
  { name: "Gaji", type: "income", icon: "briefcase" },
  { name: "Bonus", type: "income", icon: "gift" },
  { name: "Pemasukan Lainnya", type: "income", icon: "wallet" },
];
