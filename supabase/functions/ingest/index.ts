import { authenticateApiToken } from "../_shared/auth.ts";
import { createServiceRoleClient } from "../_shared/supabase.ts";
import {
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
    } else if (rule.match_type === "regex") {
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

  const auth = await authenticateApiToken(req, "ingest");
  if (!auth) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  let payload: RawEmailPayload;
  try {
    const raw = await req.json();
    payload = {
      email_id: String(raw?.email_id ?? "").trim(),
      sender: String(raw?.sender ?? "").trim().slice(0, 200),
      subject: String(raw?.subject ?? "").trim().slice(0, 300),
      body: String(raw?.body ?? "").trim(),
      received_at: String(raw?.received_at ?? new Date().toISOString()).trim(),
    };
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  if (!payload.email_id) {
    return jsonResponse({ error: "Missing email_id" }, 400);
  }

  // Filter OTP emails before touching the database
  if (isOtpEmail(payload.subject, payload.body)) {
    return jsonResponse({ status: "ignored_otp" }, 200);
  }

  const supabase = createServiceRoleClient();

  // Idempotency check across transactions and failed_emails
  const [existingTx, existingFailed] = await Promise.all([
    supabase
      .from("transactions")
      .select("id")
      .eq("email_id", payload.email_id)
      .maybeSingle(),
    supabase
      .from("failed_emails")
      .select("id")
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
      return jsonResponse({ error: failedErr.message }, 500);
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
    return jsonResponse({ error: insertErr.message }, 500);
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
