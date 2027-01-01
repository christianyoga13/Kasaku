import { createServiceRoleClient } from "./supabase.ts";
import { sendWebPushToUser } from "./push.ts";

const WIB_TIMEZONE = "Asia/Jakarta";

interface RecordedTransaction {
  id: string;
  type: "expense" | "income" | "transfer";
  amount: number;
  category_id: string | null;
  occurred_at: string;
}

function formatRp(amount: number): string {
  const safe = Math.trunc(Math.abs(amount));
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(safe);
  return `Rp${formatted}`;
}

function getWIBDateKey(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const y = parts.find((p) => p.type === "year")?.value ?? "1970";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

async function emitOnce(
  userId: string,
  eventKey: string,
  eventType: "budget_80" | "budget_100" | "daily_limit" | "income",
  message: string,
  url: string
): Promise<void> {
  const supabase = createServiceRoleClient();

  // Deduplicate via unique (user_id, event_key)
  const { error: insertErr } = await supabase.from("notification_logs").insert({
    user_id: userId,
    event_key: eventKey,
    event_type: eventType,
    message,
  });

  if (insertErr) {
    // 23505 = already sent for this period
    return;
  }

  await sendWebPushToUser(userId, {
    title: "Kasaku",
    body: message,
    url,
  });
}

export async function evaluateAndNotifyBudget(
  userId: string,
  tx: RecordedTransaction
): Promise<void> {
  // Transfers never trigger budget or income notifications
  if (tx.type === "transfer") return;

  // Rule 4: Pemasukan masuk
  if (tx.type === "income") {
    await emitOnce(
      userId,
      `income:${tx.id}`,
      "income",
      `Pemasukan ${formatRp(tx.amount)} tercatat`,
      "/"
    );
    return;
  }

  const supabase = createServiceRoleClient();
  const dateKey = getWIBDateKey(tx.occurred_at); // YYYY-MM-DD (WIB)
  const periodMonth = dateKey.slice(0, 7); // YYYY-MM (WIB)

  // Compute WIB day & month boundaries in UTC ISO
  const monthStartIso = `${periodMonth}-01T00:00:00+07:00`;
  const dayStartIso = `${dateKey}T00:00:00+07:00`;

  const [budgetsRes, monthTxRes] = await Promise.all([
    supabase
      .from("budgets")
      .select("id, category_id, period_month, amount, budget_type")
      .eq("user_id", userId)
      .in("period_month", [periodMonth, "default"]),
    supabase
      .from("transactions")
      .select("amount, category_id, occurred_at")
      .eq("user_id", userId)
      .eq("type", "expense")
      .gte("occurred_at", monthStartIso),
  ]);

  const budgets = budgetsRes.data ?? [];
  const monthExpenses = monthTxRes.data ?? [];

  // Rule 1 & 2: Monthly category budget (80% & >100%)
  if (tx.category_id) {
    const catBudget = budgets.find(
      (b) =>
        b.budget_type === "category_monthly" &&
        b.period_month === periodMonth &&
        b.category_id === tx.category_id
    );

    if (catBudget) {
      const budgetAmount = Number(catBudget.amount);
      const catSpent = monthExpenses
        .filter((e) => e.category_id === tx.category_id)
        .reduce((sum, e) => sum + Number(e.amount), 0);

      const { data: catRow } = await supabase
        .from("categories")
        .select("name")
        .eq("id", tx.category_id)
        .eq("user_id", userId)
        .maybeSingle();

      const catName = catRow?.name ?? "Kategori";

      if (catSpent > budgetAmount) {
        const over = catSpent - budgetAmount;
        await emitOnce(
          userId,
          `budget_100:${periodMonth}:${tx.category_id}`,
          "budget_100",
          `Budget ${catName} lewat ${formatRp(over)}`,
          "/budgets"
        );
      } else if (catSpent >= Math.ceil(budgetAmount * 0.8)) {
        const remaining = budgetAmount - catSpent;
        await emitOnce(
          userId,
          `budget_80:${periodMonth}:${tx.category_id}`,
          "budget_80",
          `${catName} sudah 80%, sisa ${formatRp(remaining)}`,
          "/budgets"
        );
      }
    }
  }

  // Rule 3: Daily limit exceeded
  const dailyBudget = budgets.find(
    (b) => b.budget_type === "daily_limit" && b.period_month === "default"
  );
  if (dailyBudget) {
    const dayStartMs = new Date(dayStartIso).getTime();
    const todaySpent = monthExpenses
      .filter((e) => new Date(e.occurred_at).getTime() >= dayStartMs)
      .reduce((sum, e) => sum + Number(e.amount), 0);

    if (todaySpent > Number(dailyBudget.amount)) {
      await emitOnce(
        userId,
        `daily_limit:${dateKey}`,
        "daily_limit",
        "Hari ini sudah lewat batas harian",
        "/budgets"
      );
    }
  }
}
