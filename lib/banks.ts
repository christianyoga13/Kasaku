import type { BankPreference, Transaction } from "@/lib/types";

export const MANUAL_BANK_KEY = "Manual / Catat";

export const PRESET_BANKS: string[] = [
  "BNI wondr",
  "Bank Jago",
  "BCA",
  "Mandiri",
  "SeaBank",
  "blu by BCA Digital",
  "BNI",
  "BRI",
  "GoPay",
  "OVO",
  "DANA",
  "ShopeePay",
  MANUAL_BANK_KEY,
];

export function getTransactionBankKey(tx: Pick<Transaction, "bank_name">): string {
  const name = tx.bank_name?.trim();
  return name ? name : MANUAL_BANK_KEY;
}

export function getDisabledBankSet(preferences: BankPreference[]): Set<string> {
  const disabled = new Set<string>();
  for (const pref of preferences) {
    if (!pref.is_enabled) {
      disabled.add(pref.bank_name.trim().toLowerCase());
    }
  }
  return disabled;
}

export function filterTransactionsByBanks(
  transactions: Transaction[],
  preferences: BankPreference[]
): Transaction[] {
  const disabled = getDisabledBankSet(preferences);
  if (disabled.size === 0) return transactions;

  return transactions.filter((tx) => {
    const key = getTransactionBankKey(tx).toLowerCase();
    return !disabled.has(key);
  });
}
