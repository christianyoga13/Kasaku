"use client";

import { useMemo, useState, useTransition } from "react";
import { Building2, Eye, EyeOff, Plus, RotateCcw } from "lucide-react";
import {
  enableAllBanksAction,
  toggleBankPreferenceAction,
} from "@/app/actions/banks";
import { getTransactionBankKey, PRESET_BANKS } from "@/lib/banks";
import type { BankPreference, Transaction } from "@/lib/types";

interface BanksManagerProps {
  allTransactions: Transaction[];
  bankPreferences: BankPreference[];
  supabaseReady: boolean;
}

export function BanksManager({
  allTransactions,
  bankPreferences,
  supabaseReady,
}: BanksManagerProps) {
  const [customBank, setCustomBank] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const bankRows = useMemo(() => {
    const countMap = new Map<string, number>();
    const canonicalName = new Map<string, string>();

    for (const preset of PRESET_BANKS) {
      canonicalName.set(preset.toLowerCase(), preset);
    }

    for (const tx of allTransactions) {
      const key = getTransactionBankKey(tx);
      const lower = key.toLowerCase();
      if (!canonicalName.has(lower)) {
        canonicalName.set(lower, key);
      }
      countMap.set(lower, (countMap.get(lower) ?? 0) + 1);
    }

    const enabledMap = new Map<string, boolean>();
    for (const pref of bankPreferences) {
      const lower = pref.bank_name.trim().toLowerCase();
      if (!canonicalName.has(lower)) {
        canonicalName.set(lower, pref.bank_name.trim());
      }
      enabledMap.set(lower, pref.is_enabled);
    }

    return Array.from(canonicalName.entries())
      .map(([lower, name]) => ({
        name,
        count: countMap.get(lower) ?? 0,
        isEnabled: enabledMap.get(lower) ?? true,
      }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name);
      });
  }, [allTransactions, bankPreferences]);

  const hiddenCount = bankRows.filter((b) => !b.isEnabled).length;

  const handleToggle = (bankName: string, nextEnabled: boolean) => {
    setError(null);
    startTransition(async () => {
      const res = await toggleBankPreferenceAction(bankName, nextEnabled);
      if (!res.ok) {
        setError(res.error ?? "Gagal mengubah filter bank.");
      }
    });
  };

  const handleAddCustom = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = customBank.trim();
    if (!trimmed) return;
    setError(null);
    startTransition(async () => {
      const res = await toggleBankPreferenceAction(trimmed, true);
      if (!res.ok) {
        setError(res.error ?? "Gagal menambahkan sumber bank.");
        return;
      }
      setCustomBank("");
    });
  };

  return (
    <div className="space-y-5">
      <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-on-surface">
            Pilih bank yang ingin ditampilkan
          </p>
          {hiddenCount > 0 ? (
            <button
              type="button"
              disabled={isPending || !supabaseReady}
              onClick={() => {
                setError(null);
                startTransition(async () => {
                  const res = await enableAllBanksAction();
                  if (!res.ok) setError(res.error ?? "Gagal mereset filter.");
                });
              }}
              className="inline-flex items-center gap-1 rounded-full bg-surface-container-low px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-surface-container disabled:opacity-50"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Tampilkan semua</span>
            </button>
          ) : null}
        </div>
        <p className="text-xs text-on-surface-variant leading-relaxed">
          Bank yang dimatikan tidak dihapus dari database, tetapi disembunyikan
          dari Ringkasan, daftar Transaksi, Budget, dan Rekap CSV.
        </p>
      </section>

      {error ? (
        <p className="rounded-[12px] bg-error-container px-3 py-2 text-xs font-medium text-on-error-container">
          {error}
        </p>
      ) : null}

      {/* Bank Toggles List */}
      <ul className="divide-y divide-outline-variant/40 rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest overflow-hidden">
        {bankRows.map((bank) => (
          <li
            key={bank.name}
            className="flex items-center justify-between gap-3 px-4 py-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  bank.isEnabled
                    ? "bg-primary/10 text-primary"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                <Building2 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p
                  className={`truncate text-sm font-medium ${
                    bank.isEnabled
                      ? "text-on-surface"
                      : "text-on-surface-variant line-through"
                  }`}
                >
                  {bank.name}
                </p>
                <p className="text-[11px] text-on-surface-variant tabular-nums">
                  {bank.count} transaksi tercatat
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isPending || !supabaseReady}
              onClick={() => handleToggle(bank.name, !bank.isEnabled)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-100 ease-out disabled:opacity-50 ${
                bank.isEnabled
                  ? "bg-primary text-on-primary hover:bg-primary-container"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
              }`}
            >
              {bank.isEnabled ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Tampil</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Sembunyi</span>
                </>
              )}
            </button>
          </li>
        ))}
      </ul>

      {/* Add Custom Bank Name */}
      <form
        onSubmit={handleAddCustom}
        className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-2.5"
      >
        <label
          htmlFor="custom-bank-name"
          className="block text-xs font-medium text-on-surface-variant"
        >
          Tambah nama bank / e-wallet lain
        </label>
        <div className="flex items-center gap-2">
          <input
            id="custom-bank-name"
            type="text"
            value={customBank}
            onChange={(e) => setCustomBank(e.target.value)}
            placeholder="Contoh: CIMB Niaga"
            className="h-10 flex-1 rounded-[12px] border border-outline-variant bg-surface-container-low px-3 text-sm text-on-surface outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={isPending || !supabaseReady}
            className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah</span>
          </button>
        </div>
      </form>
    </div>
  );
}
