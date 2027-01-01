import {
  cleanMerchant,
  isLikelyTransfer,
  parseRupiahInteger,
  type BankEmailParser,
  type ParsedTransaction,
  type RawEmailPayload,
} from "./types.ts";

export const mandiriParser: BankEmailParser = {
  id: "mandiri",
  bankName: "Mandiri",

  canParse(email: RawEmailPayload): boolean {
    const sender = email.sender.toLowerCase();
    const subject = email.subject.toLowerCase();
    return (
      sender.includes("bankmandiri.co.id") ||
      sender.includes("mandiri.co.id") ||
      subject.includes("livin") ||
      subject.includes("mandiri")
    );
  },

  parse(email: RawEmailPayload): ParsedTransaction | null {
    const amount = parseRupiahInteger(email.body) ?? parseRupiahInteger(email.subject);
    if (!amount) return null;

    const combined = `${email.subject}\n${email.body}`;
    let type: ParsedTransaction["type"] = "expense";
    if (isLikelyTransfer(email.subject, email.body)) {
      type = "transfer";
    } else if (/(?:transfer\s+masuk|dana\s+masuk|kredit|diterima)/i.test(combined)) {
      type = "income";
    }

    const merchantMatch =
      email.body.match(/(?:Merchant|Penerima|Tujuan|Penyedia\s+Jasa)\s*[:\-]\s*([^\n\r]{2,60})/i) ??
      email.body.match(/(?:di|ke)\s+([A-Z0-9][A-Za-z0-9\s.&'\/-]{2,50})/);

    const merchant = cleanMerchant(merchantMatch?.[1], "Transaksi Mandiri");

    return {
      type,
      amount,
      merchant,
      bank_name: "Mandiri",
      occurred_at: email.received_at || new Date().toISOString(),
      confidence: merchantMatch ? "high" : "low",
    };
  },
};
