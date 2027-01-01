import {
  cleanMerchant,
  isLikelyTransfer,
  parseRupiahInteger,
  type BankEmailParser,
  type ParsedTransaction,
  type RawEmailPayload,
} from "./types.ts";

function detectBankLabel(sender: string, subject: string): string {
  const s = `${sender} ${subject}`.toLowerCase();
  if (s.includes("seabank")) return "SeaBank";
  if (s.includes("jago")) return "Bank Jago";
  if (s.includes("blu") || s.includes("bcadigital")) return "blu by BCA Digital";
  if (s.includes("bni.co.id")) return "BNI";
  if (s.includes("bri.co.id")) return "BRI";
  if (s.includes("gopay") || s.includes("gojek")) return "GoPay";
  if (s.includes("ovo")) return "OVO";
  if (s.includes("dana")) return "DANA";
  if (s.includes("shopee")) return "ShopeePay";
  return "Bank";
}

export const genericIndonesianBankParser: BankEmailParser = {
  id: "generic-id",
  bankName: "Generic",

  canParse(_email: RawEmailPayload): boolean {
    return true;
  },

  parse(email: RawEmailPayload): ParsedTransaction | null {
    const amount = parseRupiahInteger(email.body) ?? parseRupiahInteger(email.subject);
    if (!amount) return null;

    const combined = `${email.subject}\n${email.body}`;
    let type: ParsedTransaction["type"] = "expense";
    if (isLikelyTransfer(email.subject, email.body)) {
      type = "transfer";
    } else if (/(?:dana\s+masuk|transfer\s+masuk|pembayaran\s+diterima|kredit|berhasil\s+diterima)/i.test(combined)) {
      type = "income";
    }

    const bankName = detectBankLabel(email.sender, email.subject);
    const merchantMatch = email.body.match(
      /(?:Merchant|Penerima|Tujuan|Toko|di)\s*[:\-]?\s*([A-Z0-9][A-Za-z0-9\s.&'\/-]{2,60})/i
    );
    const merchant = cleanMerchant(merchantMatch?.[1], `Transaksi ${bankName}`);

    return {
      type,
      amount,
      merchant,
      bank_name: bankName,
      occurred_at: email.received_at || new Date().toISOString(),
      confidence: "low",
    };
  },
};
