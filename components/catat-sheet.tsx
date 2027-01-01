"use client";

import { useState, useTransition } from "react";
import { Trash2, X } from "lucide-react";
import {
  createTransactionAction,
  deleteTransactionAction,
  updateTransactionAction,
} from "@/app/actions/transactions";
import type { Category, Transaction, TransactionType } from "@/lib/types";

interface CatatSheetProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  editingTransaction: Transaction | null;
  supabaseReady: boolean;
}

const TX_TYPE_OPTIONS: Array<{ value: TransactionType; label: string }> = [
  { value: "expense", label: "Pengeluaran" },
  { value: "income", label: "Pemasukan" },
  { value: "transfer", label: "Transfer" },
];

function toWIBDatetimeLocal(isoString?: string): string {
  const date = isoString ? new Date(isoString) : new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
}

function formatDigitsWithDots(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function CatatSheet({
  open,
  onClose,
  categories,
  editingTransaction,
  supabaseReady,
}: CatatSheetProps) {
  const [txType, setTxType] = useState<TransactionType>(
    editingTransaction?.type ?? "expense"
  );
  const [amountText, setAmountText] = useState<string>(
    editingTransaction ? formatDigitsWithDots(String(editingTransaction.amount)) : ""
  );
  const [categoryId, setCategoryId] = useState<string>(
    editingTransaction?.category_id ?? ""
  );
  const [merchant, setMerchant] = useState<string>(
    editingTransaction?.merchant ?? ""
  );
  const [note, setNote] = useState<string>(editingTransaction?.note ?? "");
  const [occurredAt, setOccurredAt] = useState<string>(() =>
    toWIBDatetimeLocal(editingTransaction?.occurred_at)
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!open) return null;

  const activeCategories = categories.filter(
    (c) => !c.is_archived && (txType === "income" ? c.type === "income" : c.type === "expense")
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!supabaseReady) {
      setError("Hubungkan Supabase di .env.local terlebih dahulu untuk menyimpan transaksi.");
      return;
    }

    const formData = new FormData();
    if (editingTransaction) {
      formData.set("id", editingTransaction.id);
    }
    formData.set("type", txType);
    formData.set("amount", amountText.replace(/[^\d]/g, ""));
    formData.set("category_id", txType === "transfer" ? "" : categoryId);
    formData.set("merchant", merchant);
    formData.set("note", note);
    formData.set("occurred_at", occurredAt);

    startTransition(async () => {
      const result = editingTransaction
        ? await updateTransactionAction(formData)
        : await createTransactionAction(formData);

      if (!result.ok) {
        setError(result.error ?? "Gagal menyimpan transaksi.");
        return;
      }
      onClose();
    });
  };

  const handleDelete = () => {
    if (!editingTransaction) return;
    setError(null);

    startTransition(async () => {
      const result = await deleteTransactionAction(editingTransaction.id);
      if (!result.ok) {
        setError(result.error ?? "Gagal menghapus transaksi.");
        return;
      }
      onClose();
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingTransaction ? "Edit transaksi" : "Catat transaksi"}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-t-[20px] sm:rounded-[20px] border border-outline-variant/60 bg-surface-container-lowest p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-on-surface">
            {editingTransaction ? "Edit transaksi" : "Catat transaksi"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Tutup"
            className="flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Transaction Type Chips */}
        <div className="grid grid-cols-3 gap-2">
          {TX_TYPE_OPTIONS.map((option) => {
            const selected = txType === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setTxType(option.value);
                  setCategoryId("");
                }}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors duration-100 ease-out ${
                  selected
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="catat-amount"
              className="block text-xs font-medium text-on-surface-variant"
            >
              Nominal (Rupiah)
            </label>
            <div className="flex items-center gap-2 rounded-[12px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 focus-within:border-primary">
              <span className="font-display text-lg font-bold text-on-surface-variant">
                Rp
              </span>
              <input
                id="catat-amount"
                type="text"
                inputMode="numeric"
                required
                placeholder="0"
                value={amountText}
                onChange={(e) => setAmountText(formatDigitsWithDots(e.target.value))}
                className="w-full bg-transparent font-display text-2xl font-bold text-on-surface tabular-nums outline-none placeholder:text-outline"
              />
            </div>
          </div>

          {/* Category Chips (hidden for transfer) */}
          {txType !== "transfer" ? (
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-on-surface-variant">
                Kategori
              </span>
              {activeCategories.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {activeCategories.map((cat) => {
                    const selected = categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setCategoryId(selected ? "" : cat.id)
                        }
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-100 ease-out ${
                          selected
                            ? "bg-primary text-on-primary"
                            : "border border-outline-variant/70 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant">
                  Belum ada kategori. Tambah di menu Pengaturan &rarr; Kategori.
                </p>
              )}
            </div>
          ) : (
            <p className="rounded-[12px] bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">
              Transfer antar rekening sendiri atau top-up e-wallet tidak dihitung sebagai pengeluaran.
            </p>
          )}

          {/* Merchant */}
          <div className="space-y-1.5">
            <label
              htmlFor="catat-merchant"
              className="block text-xs font-medium text-on-surface-variant"
            >
              Merchant / keterangan singkat
            </label>
            <input
              id="catat-merchant"
              type="text"
              placeholder={
                txType === "transfer"
                  ? "Contoh: Top Up GoPay"
                  : txType === "income"
                    ? "Contoh: Gaji Bulanan"
                    : "Contoh: Warteg Bahari"
              }
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              className="w-full rounded-[12px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary"
            />
          </div>

          {/* Date & Time (WIB) */}
          <div className="space-y-1.5">
            <label
              htmlFor="catat-occurred-at"
              className="block text-xs font-medium text-on-surface-variant"
            >
              Waktu (WIB)
            </label>
            <input
              id="catat-occurred-at"
              type="datetime-local"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="w-full rounded-[12px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-mono text-xs text-on-surface tabular-nums outline-none focus:border-primary"
            />
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="catat-note"
              className="block text-xs font-medium text-on-surface-variant"
            >
              Catatan (opsional)
            </label>
            <input
              id="catat-note"
              type="text"
              placeholder="Catatan tambahan"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-[12px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary"
            />
          </div>

          {error ? (
            <p className="rounded-[12px] bg-error-container px-3 py-2 text-xs font-medium text-on-error-container">
              {error}
            </p>
          ) : null}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-1">
            {editingTransaction ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                aria-label="Hapus transaksi"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-error/40 bg-error-container text-on-error-container transition-colors duration-100 ease-out hover:opacity-90 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : null}
            <button
              type="submit"
              disabled={isPending}
              className="h-11 flex-1 rounded-full bg-primary px-5 text-sm font-semibold text-on-primary transition-colors duration-100 ease-out hover:bg-primary-container disabled:opacity-50"
            >
              {isPending
                ? "Menyimpan..."
                : editingTransaction
                  ? "Simpan perubahan"
                  : "Simpan transaksi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
