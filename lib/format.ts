/**
 * Formatting helpers for Kasaku (Rupiah integer & Asia/Jakarta WIB timezone).
 * All monetary amounts are strictly integer Rupiah (no decimals).
 */

export const DEFAULT_TIMEZONE = "Asia/Jakarta";

export type TransactionType = "expense" | "income" | "transfer";

const rupiahNumberFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

/**
 * Format an integer Rupiah amount:
 * - formatRupiah(250000) -> "Rp250.000"
 * - formatRupiah(48500, { type: "expense" }) -> "-Rp48.500"
 * - formatRupiah(500000, { type: "income" }) -> "+Rp500.000"
 */
export function formatRupiah(
  amount: number,
  options?: { type?: TransactionType; showSign?: boolean }
): string {
  const safeInt = Math.trunc(Math.abs(amount));
  const formatted = rupiahNumberFormatter.format(safeInt);

  if (options?.type === "expense") {
    return `-Rp${formatted}`;
  }
  if (options?.type === "income") {
    return `+Rp${formatted}`;
  }
  if (options?.showSign && amount < 0) {
    return `-Rp${formatted}`;
  }
  if (options?.showSign && amount > 0) {
    return `+Rp${formatted}`;
  }

  return amount < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

/**
 * Return YYYY-MM-DD in Asia/Jakarta (WIB) for daily limit calculations.
 */
export function getWIBDateKey(date: Date | string = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DEFAULT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/**
 * Return YYYY-MM in Asia/Jakarta (WIB) for monthly budget calculations.
 */
export function getWIBPeriodMonth(date: Date | string = new Date()): string {
  return getWIBDateKey(date).slice(0, 7);
}

/**
 * Format compact 24-hour WIB time, e.g. "14:20".
 */
export function formatTimeWIB(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: DEFAULT_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(d)
    .replace(".", ":");
}

/**
 * Format relative WIB date label: "Hari ini", "Kemarin", or "1 Jan 2027".
 */
export function formatRelativeDateWIB(
  date: Date | string,
  now: Date = new Date()
): string {
  const targetKey = getWIBDateKey(date);
  const todayKey = getWIBDateKey(now);

  if (targetKey === todayKey) {
    return "Hari ini";
  }

  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (targetKey === getWIBDateKey(yesterday)) {
    return "Kemarin";
  }

  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: DEFAULT_TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

/**
 * Format YYYY-MM into Indonesian month label, e.g. "2027-01" -> "Januari 2027".
 */
export function formatMonthLabel(periodMonth: string): string {
  const [yearStr, monthStr] = periodMonth.split("-");
  const year = Number.parseInt(yearStr ?? "", 10);
  const month = Number.parseInt(monthStr ?? "", 10);
  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return periodMonth;
  }
  const date = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: DEFAULT_TIMEZONE,
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Shift a YYYY-MM string by deltaMonths (-1 for previous month, +1 for next).
 */
export function shiftPeriodMonth(
  periodMonth: string,
  deltaMonths: number
): string {
  const [yearStr, monthStr] = periodMonth.split("-");
  const year = Number.parseInt(yearStr ?? "", 10);
  const month = Number.parseInt(monthStr ?? "", 10);
  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return periodMonth;
  }
  const shifted = new Date(Date.UTC(year, month - 1 + deltaMonths, 15));
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}
