import { authenticateApiToken } from "../_shared/auth.ts";
import { evaluateAndNotifyBudget } from "../_shared/budget-check.ts";
import { createServiceRoleClient } from "../_shared/supabase.ts";
import {
  isNonTransactionEmail,
  isOtpEmail,
  parseBankEmail,
  type RawEmailPayload,
} from "../_shared/parsers/index.ts";

interface MerchantRuleRow {
  id: string;
  pattern: string;
  match_type: "contains" | "regex";
  category_id: string;
  force_tx_type: "expense" | "income" | "transfer" | null;
  priority: number;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function parseIsoOrNow(raw: unknown): string {
  const value = String(raw ?? "").trim();
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString();
}

function matchMerchantRule(
  merchant: string,
  rules: MerchantRuleRow[]
): MerchantRuleRow | null {
  const lowerMerchant = merchant.toLowerCase();
  for (const rule of rules) {
    if (rule.match_type === "contains") {
      if (lowerMerchant.includes(rule.pattern.toLowerCase())) {
        return rule;
      }
    } else if (rule.match_type === "regex" && rule.pattern.length <= 120) {
      try {
        if (new RegExp(rule.pattern, "i").test(merchant)) {
          return rule;
        }
      } catch {
        // Ignore invalid user regex safely
      }
    }
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 262_144) {
    return jsonResponse({ error: "Payload too large" }, 413);
  }

  const auth = await authenticateApiToken(req, "ingest");
  if (!auth) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  let payload: RawEmailPayload;
  try {
    const raw = await req.json();
    payload = {
      email_id: String(raw?.email_id ?? "").trim().slice(0, 256),
      sender: String(raw?.sender ?? "").trim().slice(0, 200),
      subject: String(raw?.subject ?? "").trim().slice(0, 300),
      body: String(raw?.body ?? "").trim().slice(0, 50_000),
      received_at: parseIsoOrNow(raw?.received_at),
    };
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  if (!payload.email_id) {
    return jsonResponse({ error: "Missing email_id" }, 400);
  }

  // Filter OTP & non-transaction (promo/info/limit/unpaid) emails before touching the database
  if (isOtpEmail(payload.subject, payload.body)) {
    return jsonResponse({ status: "ignored_otp" }, 200);
  }
  if (isNonTransactionEmail(payload.subject, payload.body)) {
    return jsonResponse({ status: "ignored_non_transaction" }, 200);
  }

  const supabase = createServiceRoleClient();

  // Idempotency check across transactions and failed_emails (scoped to user)
  const [existingTx, existingFailed] = await Promise.all([
    supabase
      .from("transactions")
      .select("id")
      .eq("user_id", auth.userId)
      .eq("email_id", payload.email_id)
      .maybeSingle(),
    supabase
      .from("failed_emails")
      .select("id")
      .eq("user_id", auth.userId)
      .eq("email_id", payload.email_id)
      .maybeSingle(),
  ]);

  if (existingTx.data || existingFailed.data) {
    return jsonResponse({ status: "duplicate" }, 200);
  }

  const parsed = parseBankEmail(payload);

  if (!parsed) {
    const { data: failedRow, error: failedErr } = await supabase
      .from("failed_emails")
      .insert({
        user_id: auth.userId,
        email_id: payload.email_id,
        sender: payload.sender,
        subject: payload.subject,
        body_snippet: payload.body.slice(0, 4000),
        error_reason: "unmatched_parser",
        status: "pending",
        received_at: payload.received_at,
      })
      .select("id")
      .single();

    if (failedErr) {
      console.error("Failed to insert failed_emails:", failedErr.code);
      return jsonResponse({ error: "Internal server error" }, 500);
    }

    return jsonResponse(
      { status: "needs_review", failed_email_id: failedRow.id },
      202
    );
  }

  // Auto-categorization using user's merchant_rules
  const { data: rulesData } = await supabase
    .from("merchant_rules")
    .select("id, pattern, match_type, category_id, force_tx_type, priority")
    .eq("user_id", auth.userId)
    .order("priority", { ascending: true });

  const matchedRule = matchMerchantRule(
    parsed.merchant,
    (rulesData ?? []) as MerchantRuleRow[]
  );

  const finalType = matchedRule?.force_tx_type ?? parsed.type;
  const finalCategoryId =
    finalType === "transfer" ? null : (matchedRule?.category_id ?? null);
  const needsReview =
    parsed.confidence === "low" ||
    (finalType !== "transfer" && finalCategoryId === null);

  const { data: insertedTx, error: insertErr } = await supabase
    .from("transactions")
    .insert({
      user_id: auth.userId,
      type: finalType,
      amount: parsed.amount,
      category_id: finalCategoryId,
      merchant: parsed.merchant,
      source: "email",
      status: needsReview ? "needs_review" : "confirmed",
      occurred_at: parsed.occurred_at,
      email_id: payload.email_id,
      bank_name: parsed.bank_name,
    })
    .select("id")
    .single();

  if (insertErr) {
    if (insertErr.code === "23505") {
      return jsonResponse({ status: "duplicate" }, 200);
    }
    console.error("Failed to insert transaction:", insertErr.code);
    return jsonResponse({ error: "Internal server error" }, 500);
  }

  // Best-effort budget threshold evaluation & Web Push notification
  try {
    await evaluateAndNotifyBudget(auth.userId, {
      id: insertedTx.id,
      type: finalType,
      amount: parsed.amount,
      category_id: finalCategoryId,
      occurred_at: parsed.occurred_at,
    });
  } catch (err) {
    console.error("Budget notification evaluation failed:", err);
  }

  return jsonResponse(
    {
      status: "recorded",
      transaction_id: insertedTx.id,
      needs_review: needsReview,
    },
    201
  );
});
