import {
  cleanMerchant,
  isLikelyTransfer,
  parseRupiahInteger,
  type BankEmailParser,
  type ParsedTransaction,
  type RawEmailPayload,
} from "./types.ts";

export const bcaParser: BankEmailParser = {
  id: "bca",
  bankName: "BCA",

  canParse(email: RawEmailPayload): boolean {
    const sender = email.sender.toLowerCase();
    const subject = email.subject.toLowerCase();
    return sender.includes("bca.co.id") || subject.includes("bca");
  },

  parse(email: RawEmailPayload): ParsedTransaction | null {
    const amount = parseRupiahInteger(email.body) ?? parseRupiahInteger(email.subject);
    if (!amount) return null;

    const combined = `${email.subject}\n${email.body}`;
    let type: ParsedTransaction["type"] = "expense";
    if (isLikelyTransfer(email.subject, email.body)) {
      type = "transfer";
    } else if (/(?:dana\s+masuk|transfer\s+masuk|kredit|berhasil\s+diterima)/i.test(combined)) {
      type = "income";
    }

    const merchantMatch =
      email.body.match(/(?:Merchant|Penerima|Tujuan|di)\s*[:\-]?\s*([A-Z0-9][A-Za-z0-9\s.&'\/-]{2,60})/i) ??
      email.body.match(/(?:Nama\s+Penerima|Kepada)\s*[:\-]?\s*([A-Za-z0-9\s.&'\/-]{2,60})/i);

    const merchant = cleanMerchant(merchantMatch?.[1], "Transaksi BCA");

    return {
      type,
      amount,
      merchant,
      bank_name: "BCA",
      occurred_at: email.received_at || new Date().toISOString(),
      confidence: merchantMatch ? "high" : "low",
    };
  },
};
