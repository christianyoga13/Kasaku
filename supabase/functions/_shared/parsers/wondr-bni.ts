import {
  cleanMerchant,
  isLikelyTransfer,
  parseRupiahInteger,
  stripHtml,
  type BankEmailParser,
  type ParsedTransaction,
  type RawEmailPayload,
} from "./types.ts";

export const wondrBniParser: BankEmailParser = {
  id: "wondr-bni",
  bankName: "BNI wondr",

  canParse(email: RawEmailPayload): boolean {
    const sender = email.sender.toLowerCase();
    return sender.includes("wondr@bni.co.id") || sender.includes("bni.co.id");
  },

  parse(email: RawEmailPayload): ParsedTransaction | null {
    const text = stripHtml(email.body);
    const subjectLower = email.subject.toLowerCase();

    // Prefer "Total Rp..." (includes admin fee for transfers), fallback to "Nominal Rp..."
    const totalMatch = text.match(/Total\s+(Rp\.?\s*[0-9.,]+)/i);
    const nominalMatch = text.match(/Nominal\s+(Rp\.?\s*[0-9.,]+)/i);
    const amount =
      (totalMatch ? parseRupiahInteger(totalMatch[1]) : null) ??
      (nominalMatch ? parseRupiahInteger(nominalMatch[1]) : null) ??
      parseRupiahInteger(text);

    if (!amount) return null;

    let type: ParsedTransaction["type"] = "expense";
    if (
      subjectLower.includes("top-up") ||
      subjectLower.includes("top up") ||
      isLikelyTransfer(email.subject, text)
    ) {
      type = "transfer";
    } else if (/(?:dana\s+masuk|transfer\s+masuk|berhasil\s+diterima)/i.test(text)) {
      type = "income";
    }

    // Extract recipient between "Penerima" and "Sumber dana"
    const recipientMatch = text.match(
      /Penerima\s+(.+?)\s+(?:Sumber\s+dana|Tanggal\s+&|Nominal|Detail)/i
    );
    let rawMerchant = recipientMatch?.[1] ?? "";
    // Remove trailing postal/location noise like ", 12930, ID"
    rawMerchant = rawMerchant.replace(/,?\s*\d{5},\s*ID\b/i, "").trim();

    // Detect self-transfer: recipient name matches account holder name in "Sumber dana"
    const sourceMatch = text.match(/Sumber\s+dana\s+([A-Z\s]{4,40})/i);
    if (
      subjectLower.includes("transfer") &&
      sourceMatch &&
      rawMerchant
    ) {
      const firstTwoWords = sourceMatch[1]
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .join(" ")
        .toLowerCase();
      if (
        firstTwoWords.length >= 6 &&
        rawMerchant.toLowerCase().includes(firstTwoWords)
      ) {
        type = "transfer";
      }
    }

    const merchant = cleanMerchant(rawMerchant, "Transaksi BNI wondr");

    return {
      type,
      amount,
      merchant,
      bank_name: "BNI wondr",
      occurred_at: email.received_at || new Date().toISOString(),
      confidence: recipientMatch ? "high" : "low",
    };
  },
};
