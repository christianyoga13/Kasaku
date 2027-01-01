import {
  cleanMerchant,
  isLikelyTransfer,
  parseRupiahInteger,
  stripHtml,
  type BankEmailParser,
  type ParsedTransaction,
  type RawEmailPayload,
} from "./types.ts";

const BCA_STOP_LABELS =
  "(?:Merchant\\s+Location|Location|Acquirer|Terminal\\s+ID|Customer\\s+PAN|Merchant\\s+PAN|Bill\\s+Total|Total\\s+Payment|Total\\s+Amount|Amount|Nominal|Fee|Admin\\s+Fee|Description|Remark|Reference|Source\\s+of\\s+Fund|Status|Transaction\\s+Date|Transfer\\s+Type|BCA\\s+Virtual\\s+Account|Convenience\\s+Fee|$)";

function extractBcaMerchant(text: string): string | null {
  const patterns: RegExp[] = [
    // myBCA Virtual Account: "Company/Product Name : PT TOKOPEDIA / TOKOPEDIA"
    new RegExp(
      `Company\\s*\\/\\s*Product\\s+Name\\s*:\\s*(.+?)(?=\\s+${BCA_STOP_LABELS})`,
      "i"
    ),
    // myBCA QRIS: "Merchant Name : KOPI KENANGAN" or "Payment to : KOPI KENANGAN"
    new RegExp(
      `Merchant\\s+Name\\s*:\\s*(.+?)(?=\\s+${BCA_STOP_LABELS})`,
      "i"
    ),
    new RegExp(
      `Payment\\s+to\\s*:\\s*(.+?)(?=\\s+${BCA_STOP_LABELS})`,
      "i"
    ),
    // myBCA Transfer: "Beneficiary Name : ..." / "Recipient Name : ..." / "To : ..."
    new RegExp(
      `(?:Beneficiary|Recipient)\\s+Name\\s*:\\s*(.+?)(?=\\s+${BCA_STOP_LABELS})`,
      "i"
    ),
    new RegExp(
      `Nama\\s+Penerima\\s*:\\s*(.+?)(?=\\s+${BCA_STOP_LABELS})`,
      "i"
    ),
    // Indonesian BCA QRIS: "di KOPI KENANGAN pada ..."
    /\bdi\s+([A-Z0-9][A-Za-z0-9\s.&'\/-]{2,60}?)(?=\s+(?:pada|sebesar|berhasil|tanggal|jam)\b|$)/i,
    // Fallback "Name : ..." (excluding Merchant/Company/Product/Beneficiary already checked)
    new RegExp(
      `\\bName\\s*:\\s*(.+?)(?=\\s+${BCA_STOP_LABELS})`,
      "i"
    ),
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    const candidate = match?.[1]?.trim();
    if (
      candidate &&
      !/^(?:location|merchant\s+location|successful|bca)$/i.test(candidate)
    ) {
      return candidate;
    }
  }

  return null;
}

export const bcaParser: BankEmailParser = {
  id: "bca",
  bankName: "BCA",

  canParse(email: RawEmailPayload): boolean {
    const sender = email.sender.toLowerCase();
    const subject = email.subject.toLowerCase();
    return (
      sender.includes("bca.co.id") ||
      subject.includes("bca") ||
      subject.includes("internet transaction journal")
    );
  },

  parse(email: RawEmailPayload): ParsedTransaction | null {
    const text = stripHtml(email.body);

    const labeledAmount = text.match(
      /(?:Total\s+Payment|Total\s+Pembayaran|Total\s+Transaksi|Bill\s+Total|Jumlah\s+Transfer|Nominal|Total\s+Amount|Amount|Total)\s*[:\-]?\s*((?:Rp\.?|IDR)\s*[0-9.,]+)/i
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
    } else if (
      /(?:dana\s+masuk|transfer\s+masuk|kredit|berhasil\s+diterima|incoming\s+transfer)/i.test(
        combined
      )
    ) {
      type = "income";
    }

    const rawMerchant = extractBcaMerchant(text);
    const merchant = cleanMerchant(rawMerchant, "Transaksi BCA");

    return {
      type,
      amount,
      merchant,
      bank_name: "BCA",
      occurred_at: email.received_at || new Date().toISOString(),
      confidence: rawMerchant ? "high" : "low",
    };
  },
};
