import { authenticateApiToken } from "../_shared/auth.ts";
import { evaluateAndNotifyBudget } from "../_shared/budget-check.ts";
import { createServiceRoleClient } from "../_shared/supabase.ts";

type TxType = "expense" | "income" | "transfer";
const VALID_TYPES: TxType[] = ["expense", "income", "transfer"];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function parseIntegerAmount(raw: unknown): number | null {
  const digits = String(raw ?? "").replace(/[^\d]/g, "");
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

function parseIsoOrNow(raw: unknown): string {
  const value = String(raw ?? "").trim();
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString();
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 32_768) {
    return jsonResponse({ error: "Payload too large" }, 413);
  }

  const auth = await authenticateApiToken(req, "quick_add");
  if (!auth) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const rawType = String(body.type ?? "expense").toLowerCase().trim();
  const type: TxType =
    rawType === "pemasukan"
      ? "income"
      : rawType === "pengeluaran"
        ? "expense"
        : (rawType as TxType);

  if (!VALID_TYPES.includes(type)) {
    return jsonResponse({ error: "Invalid type (expense, income, transfer)" }, 400);
  }

  const amount = parseIntegerAmount(body.amount);
  if (!amount) {
    return jsonResponse({ error: "Amount must be a positive integer Rupiah" }, 400);
  }

  const categoryName = String(body.category_name ?? "").trim().slice(0, 60);
  const merchant = String(body.merchant ?? "").trim().slice(0, 120);
  const note = String(body.note ?? "").trim().slice(0, 500) || null;
  const occurredAt = parseIsoOrNow(body.occurred_at);

  const supabase = createServiceRoleClient();

  let categoryId: string | null = null;
  if (type !== "transfer" && categoryName) {
    const { data: catRows } = await supabase
      .from("categories")
      .select("id, name")
      .eq("user_id", auth.userId)
      .eq("is_archived", false);

    const matched = (catRows ?? []).find(
      (c) => c.name.toLowerCase() === categoryName.toLowerCase()
    );
    categoryId = matched?.id ?? null;
  }

  const { data: inserted, error } = await supabase
    .from("transactions")
    .insert({
      user_id: auth.userId,
      type,
      amount,
      category_id: categoryId,
      merchant: merchant || (type === "transfer" ? "Transfer" : categoryName || "Catat"),
      note,
      source: "shortcut",
      status: "confirmed",
      occurred_at: occurredAt,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Quick-add insert failed:", error.code);
    return jsonResponse({ error: "Internal server error" }, 500);
  }

  try {
    await evaluateAndNotifyBudget(auth.userId, {
      id: inserted.id,
      type,
      amount,
      category_id: categoryId,
      occurred_at: occurredAt,
    });
  } catch (err) {
    console.error("Quick-add budget evaluation failed:", err);
  }

  return jsonResponse(
    {
      status: "recorded",
      transaction_id: inserted.id,
      amount,
      type,
    },
    201
  );
});
