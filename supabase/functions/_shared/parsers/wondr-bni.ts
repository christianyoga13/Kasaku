import {
  cleanMerchant,
  isLikelyTransfer,
  parseRupiahInteger,
  stripHtml,
  type BankEmailParser,
  type ParsedTransaction,
  type RawEmailPayload,
} from "./types.ts";

function stripIndonesianCitySuffix(raw: string): string {
  return raw
    .replace(
      /,?\s*(?:JAKARTA\s+(?:SELATAN|PUSAT|BARAT|TIMUR|UTARA)|TANGERANG\s+SELATAN|TANGERANG|BEKASI|DEPOK|BOGOR|BANDUNG|SURABAYA|SEMARANG|MEDAN|YOGYAKARTA|DENPASAR)[,\s]*\d{5}[,\s]*ID\b/gi,
      ""
    )
    .replace(/,?\s*\d{5},?\s*ID\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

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

    // Extract recipient between "Penerima" and "Sumber dana" (HTML layout)
    // Also handle plain-text layout where "Penerima" and "Sumber dana" headers appear together
    const recipientMatch =
      text.match(
        /Penerima\s+(?!Sumber\s+dana)(.+?)\s+(?:Sumber\s+dana|Tanggal\s+&|Nominal|Detail)/i
      ) ??
      text.match(
        /Penerima\s+Sumber\s+dana\s+(.+?)\s+(?:Tanggal\s+&|Nominal|Detail)/i
      );

    let rawMerchant = recipientMatch?.[1] ?? "";
    rawMerchant = stripIndonesianCitySuffix(rawMerchant);

    // Detect self-transfer: compare account holder greeting ("Hai, <NAME>") with recipient
    const greetingMatch = text.match(/Hai,\s*([A-Z\s]{4,50}?)(?:\s+Terima\s+kasih|$)/i);
    const sourceMatch = text.match(/Sumber\s+dana\s+([A-Z\s]{4,50})/i);
    const ownerName = (greetingMatch?.[1] ?? sourceMatch?.[1] ?? "").trim();

    if (subjectLower.includes("transfer") && ownerName && rawMerchant) {
      const firstTwoWords = ownerName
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

    // Strip trailing account number like " • 7611073953" for cleaner display
    rawMerchant = rawMerchant.replace(/\s*[•·]\s*[\d*]{4,}\b/g, "").trim();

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
