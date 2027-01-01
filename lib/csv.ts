import { formatTimeWIB, getWIBDateKey } from "@/lib/format";
import type { Transaction } from "@/lib/types";

const FORMULA_TRIGGER = /^[=+\-@\t\r]/;

/**
 * Sanitize a cell against CSV formula injection (Excel/Numbers) and apply RFC-4180 quoting.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = FORMULA_TRIGGER.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

const TYPE_ID_LABEL: Record<Transaction["type"], string> = {
  expense: "Pengeluaran",
  income: "Pemasukan",
  transfer: "Transfer",
};

const SOURCE_ID_LABEL: Record<Transaction["source"], string> = {
  email: "Email",
  shortcut: "Catat",
  manual: "Manual",
};

/**
 * Build a UTF-8 BOM CSV string for Kasaku transactions.
 */
export function buildTransactionsCsv(transactions: Transaction[]): string {
  const headers = [
    "Tanggal (WIB)",
    "Waktu (WIB)",
    "Tipe",
    "Nominal (Rp)",
    "Kategori",
    "Merchant",
    "Sumber",
    "Bank",
    "Catatan",
  ];

  const rows = transactions.map((tx) =>
    [
      getWIBDateKey(tx.occurred_at),
      formatTimeWIB(tx.occurred_at),
      TYPE_ID_LABEL[tx.type],
      tx.amount,
      tx.type === "transfer" ? "Transfer" : (tx.category?.name ?? ""),
      tx.merchant,
      SOURCE_ID_LABEL[tx.source],
      tx.bank_name ?? "",
      tx.note ?? "",
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  // UTF-8 BOM ensures Excel & Apple Numbers decode cleanly
  return `\uFEFF${[headers.map(escapeCsvCell).join(","), ...rows].join("\r\n")}`;
}

export function triggerCsvDownload(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
