import { authenticateApiToken } from "../_shared/auth.ts";
import { createServiceRoleClient } from "../_shared/supabase.ts";

const DEFAULT_TZ = "Asia/Jakarta";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function getDateKeyInTz(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const y = parts.find((p) => p.type === "year")?.value ?? "1970";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const auth = await authenticateApiToken(req, "summary");
  if (!auth) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const now = new Date();
  const todayDate = getDateKeyInTz(now, DEFAULT_TZ); // YYYY-MM-DD (WIB)
  const periodMonth = todayDate.slice(0, 7); // YYYY-MM (WIB)
  const monthStartMs = new Date(`${periodMonth}-01T00:00:00+07:00`).getTime();
  const dayStartMs = new Date(`${todayDate}T00:00:00+07:00`).getTime();

  const supabase = createServiceRoleClient();

  const [txRes, budgetsRes, reviewTxRes, failedEmailsRes] = await Promise.all([
    supabase
      .from("transactions")
      .select("type, amount, occurred_at")
      .eq("user_id", auth.userId)
      .in("type", ["expense", "income"]),
    supabase
      .from("budgets")
      .select("amount, budget_type, period_month")
      .eq("user_id", auth.userId)
      .in("period_month", [periodMonth, "default"]),
    supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.userId)
      .eq("status", "needs_review"),
    supabase
      .from("failed_emails")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.userId)
      .eq("status", "pending"),
  ]);

  if (txRes.error || budgetsRes.error) {
    console.error("Summary query failed:", txRes.error?.code, budgetsRes.error?.code);
    return jsonResponse({ error: "Internal server error" }, 500);
  }

  let carryOverBalance = 0;
  let todayExpense = 0;
  let monthlyIncome = 0;
  let monthlyExpense = 0;

  for (const tx of txRes.data ?? []) {
    const amt = Number(tx.amount);
    const txMs = new Date(tx.occurred_at).getTime();

    if (txMs < monthStartMs) {
      if (tx.type === "income") carryOverBalance += amt;
      else if (tx.type === "expense") carryOverBalance -= amt;
      continue;
    }

    if (tx.type === "income") {
      monthlyIncome += amt;
    } else if (tx.type === "expense") {
      monthlyExpense += amt;
      if (txMs >= dayStartMs) {
        todayExpense += amt;
      }
    }
    // transfer is strictly excluded
  }

  let dailyLimit: number | null = null;
  let monthlyBudgetTotal = 0;

  for (const b of budgetsRes.data ?? []) {
    if (b.budget_type === "daily_limit" && b.period_month === "default") {
      dailyLimit = Number(b.amount);
    } else if (
      b.budget_type === "category_monthly" &&
      b.period_month === periodMonth
    ) {
      monthlyBudgetTotal += Number(b.amount);
    }
  }

  const monthlyBudgetRemaining =
    monthlyBudgetTotal > 0 ? monthlyBudgetTotal - monthlyExpense : null;
  const needsReviewCount =
    (reviewTxRes.count ?? 0) + (failedEmailsRes.count ?? 0);

  return jsonResponse({
    period_month: periodMonth,
    today_date: todayDate,
    today_expense: todayExpense,
    daily_limit: dailyLimit,
    carry_over_balance: carryOverBalance,
    monthly_income: monthlyIncome,
    monthly_expense: monthlyExpense,
    monthly_balance: carryOverBalance + (monthlyIncome - monthlyExpense),
    monthly_budget_total: monthlyBudgetTotal > 0 ? monthlyBudgetTotal : null,
    monthly_budget_remaining: monthlyBudgetRemaining,
    needs_review_count: needsReviewCount,
    updated_at: now.toISOString(),
  });
});
