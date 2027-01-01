"use client";

import { useCatatSheet } from "@/components/app-shell";
import {
  formatRelativeDateWIB,
  formatRupiah,
  formatTimeWIB,
} from "@/lib/format";
import type { Transaction } from "@/lib/types";

interface TransactionListProps {
  transactions: Transaction[];
  emptyMessage?: string;
}

const SOURCE_LABEL: Record<Transaction["source"], string> = {
  email: "Email",
  shortcut: "Catat",
  manual: "Manual",
};

export function TransactionList({
  transactions,
  emptyMessage = "Belum ada transaksi tercatat.",
}: TransactionListProps) {
  const { openEdit } = useCatatSheet();

  if (transactions.length === 0) {
    return (
      <div className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest px-4 py-8 text-center">
        <p className="text-sm text-on-surface-variant">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-outline-variant/40 rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest overflow-hidden">
      {transactions.map((tx) => {
        const amountColor =
          tx.type === "income"
            ? "text-success"
            : tx.type === "transfer"
              ? "text-on-surface-variant"
              : "text-on-surface";

        const categoryLabel =
          tx.type === "transfer"
            ? "Transfer"
            : tx.category?.name ?? "Tanpa kategori";

        return (
          <li key={tx.id}>
            <button
              type="button"
              onClick={() => openEdit(tx)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-100 ease-out hover:bg-surface-container-low active:bg-surface-container"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="truncate text-sm font-medium text-on-surface">
                  {tx.merchant || "Transaksi"}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant">
                  <span>{categoryLabel}</span>
                  <span>·</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {formatRelativeDateWIB(tx.occurred_at)}{" "}
                    {formatTimeWIB(tx.occurred_at)}
                  </span>
                  <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-medium">
                    {SOURCE_LABEL[tx.source]}
                  </span>
                </div>
              </div>
              <p
                className={`shrink-0 text-sm font-semibold tabular-nums ${amountColor}`}
              >
                {tx.type === "transfer"
                  ? formatRupiah(tx.amount)
                  : formatRupiah(tx.amount, { type: tx.type })}
              </p>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
