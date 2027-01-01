export interface RawEmailPayload {
  email_id: string;
  sender: string;
  subject: string;
  body: string;
  received_at: string;
}

export interface ParsedTransaction {
  type: "expense" | "income" | "transfer";
  amount: number; // Integer Rupiah
  merchant: string;
  bank_name: string;
  occurred_at: string; // ISO-8601
  confidence: "high" | "low";
}

export interface BankEmailParser {
  readonly id: string;
  readonly bankName: string;
  canParse(email: RawEmailPayload): boolean;
  parse(email: RawEmailPayload): ParsedTransaction | null;
}

const OTP_PATTERNS = [
  /\botp\b/i,
  /kode\s+verifikasi/i,
  /one[-\s]?time\s+password/i,
  /jangan\s+berikan\s+kode/i,
  /kode\s+rahasia/i,
  /verification\s+code/i,
];

const NON_TRANSACTION_PATTERNS = [
  /\b(?:promo|promosi|cashback|diskon|voucher|undian|hadiah|menangkan|penawaran\s+spesial)\b/i,
  /\b(?:syarat\s+dan\s+ketentuan|terms\s+and\s+conditions|kebijakan\s+privasi|newsletter)\b/i,
  /\b(?:will\s+be\s+inactive|is\s+inactive|has\s+been\s+closed|deleted\s+one\s+of\s+your)\b/i,
  /\b(?:limit\s+transaksi|ubah\s+limit|perubahan\s+limit|e-?statement|recruitment)\b/i,
  /\b(?:menunggu\s+pembayaran|belum\s+dibayar|gagal\s+diproses|transaksi\s+gagal)\b/i,
];

const TRANSACTION_INTENT_PATTERNS = [
  /transaksi\s+berhasil/i,
  /transfer\s+berhasil/i,
  /pembayaran\s+berhasil/i,
  /top[\s-]?up\s+berhasil/i,
  /bukti\s+(?:transaksi|transfer|pembayaran)/i,
  /notifikasi\s+(?:transaksi|transfer|pembayaran)/i,
  /internet\s+transaction\s+journal/i,
  /you\s+just\s+made\s+a\s+transaction/i,
  /you\s+have\s+made\s+a\s+payment/i,
  /transaction\s+status\s*[:\-]?\s*successful/i,
  /status\s*:\s*successful/i,
  /berhasil\s+(?:diproses|diterima|dikirim)/i,
  /(?:dana\s+masuk|transfer\s+masuk|pembayaran\s+diterima)/i,
];

const TRANSFER_PATTERNS = [
  /top\s*-?\s*up\s+(?:gopay|ovo|dana|shopeepay|linkaja|isaku|flazz|emoney|e-money)/i,
  /(?:isi\s+saldo|top\s*-?\s*up)\s+(?:e-?wallet|dompet)/i,
  /transfer\s+ke\s+rekening\s+sendiri/i,
  /pindah\s+dana/i,
];

export function isOtpEmail(subject: string, body: string): boolean {
  const combined = `${subject}\n${body}`;
  return OTP_PATTERNS.some((pattern) => pattern.test(combined));
}

export function isNonTransactionEmail(subject: string, body: string): boolean {
  const text = stripHtml(`${subject}\n${body}`);
  const hasExplicitTx = TRANSACTION_INTENT_PATTERNS.some((p) => p.test(text));
  if (NON_TRANSACTION_PATTERNS.some((p) => p.test(text)) && !hasExplicitTx) {
    return true;
  }
  return !hasExplicitTx;
}

export function hasTransactionIntent(subject: string, body: string): boolean {
  const text = stripHtml(`${subject}\n${body}`);
  return TRANSACTION_INTENT_PATTERNS.some((p) => p.test(text));
}

export function isLikelyTransfer(subject: string, body: string): boolean {
  const combined = `${subject}\n${body}`;
  return TRANSFER_PATTERNS.some((pattern) => pattern.test(combined));
}

/**
 * Parse Indonesian Rupiah strings such as:
 * "Rp 150.000,00", "Rp45.000", "IDR 1,250,000.00", "IDR 250.000"
 * Returns positive integer Rupiah or null.
 */
export function parseRupiahInteger(text: string): number | null {
  const match = text.match(
    /(?:Rp\.?|IDR)\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})?|[0-9]+)/i
  );
  if (!match) return null;

  let raw = match[1].trim();
  // Strip trailing decimal cents like ,00 / .00 / ,0 / .0
  if (/[.,]\d{1,2}$/.test(raw)) {
    raw = raw.replace(/[.,]\d{1,2}$/, "");
  }
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return null;

  const value = Number.parseInt(digits, 10);
  if (!Number.isSafeInteger(value) || value <= 0) return null;
  return value;
}

export function cleanMerchant(raw: string | null | undefined, fallback: string): string {
  const cleaned = (raw ?? "")
    .replace(/\s+/g, " ")
    .replace(/^[:\-\s]+|[:\-\s.]+$/g, "")
    .trim()
    .slice(0, 120);
  return cleaned || fallback;
}

export function stripHtml(raw: string): string {
  return raw
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}
