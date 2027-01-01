import {
  cleanMerchant,
  isLikelyTransfer,
  parseRupiahInteger,
  stripHtml,
  type BankEmailParser,
  type ParsedTransaction,
  type RawEmailPayload,
} from "./types.ts";

export const jagoParser: BankEmailParser = {
  id: "jago",
  bankName: "Bank Jago",

  canParse(email: RawEmailPayload): boolean {
    const sender = email.sender.toLowerCase();
    return sender.includes("noreply@jago.com");
  },

  parse(email: RawEmailPayload): ParsedTransaction | null {
    const text = stripHtml(email.body);

    // Must contain a transaction summary & Amount Rp ... (skips pocket inactive/card notices)
    if (!/Transaction\s+Summary/i.test(text) && !/Amount\s+Rp/i.test(text)) {
      return null;
    }

    const amountMatch = text.match(/Amount\s+(Rp\.?\s*[0-9.,]+)/i);
    const amount =
      (amountMatch ? parseRupiahInteger(amountMatch[1]) : null) ??
      parseRupiahInteger(text);

    if (!amount) return null;

    const combined = `${email.subject}\n${text}`;
    let type: ParsedTransaction["type"] = "expense";
    if (isLikelyTransfer(email.subject, text)) {
      type = "transfer";
    } else if (/(?:you\s+have\s+received|money\s+received|dana\s+masuk|transfer\s+masuk)/i.test(combined)) {
      type = "income";
    }

    // Subject often has "You have made a payment to Z J Coffee, Makanan💸"
    const subjectMerchant = email.subject
      .match(/(?:payment\s+to|transfer\s+to)\s+(.+)$/i)?.[1]
      ?.replace(/[\u{1F300}-\u{1FAFF}]/gu, "")
      .trim();

    const bodyMerchant = text
      .match(/\bTo\s+(.+?)\s+(?:\d{10,}|Amount\b)/i)?.[1]
      ?.trim();

    const merchant = cleanMerchant(
      subjectMerchant || bodyMerchant,
      "Transaksi Bank Jago"
    );

    return {
      type,
      amount,
      merchant,
      bank_name: "Bank Jago",
      occurred_at: email.received_at || new Date().toISOString(),
      confidence: subjectMerchant || bodyMerchant ? "high" : "low",
    };
  },
};
