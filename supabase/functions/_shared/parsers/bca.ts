import {
  cleanMerchant,
  isLikelyTransfer,
  parseRupiahInteger,
  stripHtml,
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
    const text = stripHtml(email.body);

    const labeledAmount = text.match(
      /(?:Total\s+Pembayaran|Total\s+Transaksi|Jumlah\s+Transfer|Nominal|Total)\s*[:\-]?\s*((?:Rp\.?|IDR)\s*[0-9.,]+)/i
    );
    const amount =
      (labeledAmount ? parseRupiahInteger(labeledAmount[1]) : null) ??
      parseRupiahInteger(text) ??
      parseRupiahInteger(email.subject);
    if (!amount) return null;

    const combined = `${email.subject}\n${text}`;
    let type: ParsedTransaction["type"] = "expense";
    if (isLikelyTransfer(email.subject, text)) {
      type = "transfer";
    } else if (/(?:dana\s+masuk|transfer\s+masuk|kredit|berhasil\s+diterima)/i.test(combined)) {
      type = "income";
    }

    const merchantMatch =
      text.match(/(?:Merchant|Penerima|Tujuan|di)\s*[:\-]?\s*([A-Z0-9][A-Za-z0-9\s.&'\/-]{2,60})/i) ??
      text.match(/(?:Nama\s+Penerima|Kepada)\s*[:\-]?\s*([A-Za-z0-9\s.&'\/-]{2,60})/i);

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
