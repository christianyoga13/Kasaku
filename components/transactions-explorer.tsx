"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Search, X } from "lucide-react";
import { useCatatSheet } from "@/components/app-shell";
import { BankLeadingIcon, BankSourcePill } from "@/components/bank-badge";
import { buildTransactionsCsv, triggerCsvDownload } from "@/lib/csv";
import {
  formatMonthLabel,
  formatRelativeDateWIB,
  formatRupiah,
  formatTimeWIB,
  getWIBDateKey,
  getWIBPeriodMonth,
  shiftPeriodMonth,
} from "@/lib/format";
import type { Category, Transaction, TransactionType } from "@/lib/types";

interface TransactionsExplorerProps {
  transactions: Transaction[];
  categories: Category[];
  initialMonth: string;
}

type FilterType = "all" | TransactionType;

const TYPE_CHIPS: Array<{ value: FilterType; label: string }> = [
  { value: "all", label: "Semua" },
  { value: "expense", label: "Pengeluaran" },
  { value: "income", label: "Pemasukan" },
  { value: "transfer", label: "Transfer" },
];

export function TransactionsExplorer({
  transactions,
  categories,
  initialMonth,
}: TransactionsExplorerProps) {
  const { openEdit } = useCatatSheet();
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonth);
  const [allMonths, setAllMonths] = useState<boolean>(false);
  const [selectedType, setSelectedType] = useState<FilterType>("all");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [query, setQuery] = useState<string>("");

  const activeCategories = useMemo(
    () => categories.filter((c) => !c.is_archived),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return transactions.filter((tx) => {
      if (!allMonths && getWIBPeriodMonth(tx.occurred_at) !== selectedMonth) {
        return false;
      }
      if (selectedType !== "all" && tx.type !== selectedType) {
        return false;
      }
      if (selectedCategoryId !== "all") {
        if (selectedCategoryId === "uncategorized") {
          if (tx.category_id !== null || tx.type === "transfer") return false;
        } else if (tx.category_id !== selectedCategoryId) {
          return false;
        }
      }
      if (q) {
        const haystack =
          `${tx.merchant} ${tx.note ?? ""} ${tx.category?.name ?? ""} ${tx.bank_name ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    transactions,
    allMonths,
    selectedMonth,
    selectedType,
    selectedCategoryId,
    query,
  ]);

  const totals = useMemo(() => {
    let expense = 0;
    let income = 0;
    for (const tx of filtered) {
      if (tx.type === "expense") expense += tx.amount;
      else if (tx.type === "income") income += tx.amount;
    }
    return { expense, income };
  }, [filtered]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{
      dateKey: string;
      label: string;
      dayExpense: number;
      items: Transaction[];
    }> = [];
    const map = new Map<string, (typeof groups)[number]>();

    for (const tx of filtered) {
      const dateKey = getWIBDateKey(tx.occurred_at);
      let group = map.get(dateKey);
      if (!group) {
        group = {
          dateKey,
          label: formatRelativeDateWIB(tx.occurred_at),
          dayExpense: 0,
          items: [],
        };
        map.set(dateKey, group);
        groups.push(group);
      }
      group.items.push(tx);
      if (tx.type === "expense") {
        group.dayExpense += tx.amount;
      }
    }

    return groups;
  }, [filtered]);

  const hasActiveFilter =
    selectedType !== "all" ||
    selectedCategoryId !== "all" ||
    query.trim().length > 0 ||
    allMonths;

  return (
    <div className="space-y-4">
      {/* Month Switcher */}
      <div className="flex items-center justify-between gap-2 rounded-[12px] border border-outline-variant/60 bg-surface-container-lowest px-2 py-1.5">
        <button
          type="button"
          onClick={() => {
            setAllMonths(false);
            setSelectedMonth((m) => shiftPeriodMonth(m, -1));
          }}
          aria-label="Bulan sebelumnya"
          className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setAllMonths((v) => !v)}
          className="rounded-full px-3 py-1 text-xs font-semibold text-on-surface hover:bg-surface-container-low"
        >
          {allMonths ? "Semua bulan" : formatMonthLabel(selectedMonth)}
        </button>

        <button
          type="button"
          onClick={() => {
            setAllMonths(false);
            setSelectedMonth((m) => shiftPeriodMonth(m, 1));
          }}
          aria-label="Bulan berikutnya"
          className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-on-surface-variant" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari merchant atau catatan..."
          className="h-10 w-full rounded-full border border-outline-variant/70 bg-surface-container-lowest pl-10 pr-9 text-sm text-on-surface outline-none focus:border-primary"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian"
            className="absolute right-2.5 flex h-6 w-6 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {/* Type Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
        {TYPE_CHIPS.map((chip) => {
          const active = selectedType === chip.value;
          return (
            <button
              key={chip.value}
              type="button"
              onClick={() => setSelectedType(chip.value)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-100 ease-out ${
                active
                  ? "bg-primary text-on-primary"
                  : "border border-outline-variant/70 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Category Filter Chips */}
      {activeCategories.length > 0 && selectedType !== "transfer" ? (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCategoryId("all")}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-100 ease-out ${
              selectedCategoryId === "all"
                ? "bg-surface-variant text-on-surface"
                : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            Semua kategori
          </button>
          {activeCategories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategoryId(active ? "all" : cat.id)
                }
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-100 ease-out ${
                  active
                    ? "bg-surface-variant text-on-surface"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Compact Filtered Summary + Export CSV */}
      <div className="flex items-stretch gap-2">
        <div className="grid flex-1 grid-cols-2 gap-2">
          <div className="rounded-[12px] bg-surface-container-low px-3 py-2.5">
            <p className="text-[11px] text-on-surface-variant">
              Pengeluaran ({filtered.length})
            </p>
            <p className="font-display text-sm font-semibold text-on-surface tabular-nums truncate">
              {formatRupiah(totals.expense)}
            </p>
          </div>
          <div className="rounded-[12px] bg-surface-container-low px-3 py-2.5">
            <p className="text-[11px] text-on-surface-variant">Pemasukan</p>
            <p className="font-display text-sm font-semibold text-success tabular-nums truncate">
              {formatRupiah(totals.income)}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => {
            const csv = buildTransactionsCsv(filtered);
            const suffix = allMonths ? "semua" : selectedMonth;
            triggerCsvDownload(csv, `kasaku-transaksi-${suffix}.csv`);
          }}
          aria-label="Export CSV"
          title="Export CSV"
          className="flex w-11 shrink-0 items-center justify-center rounded-[12px] border border-outline-variant/60 bg-surface-container-lowest text-primary hover:bg-surface-container-low disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
        </button>
      </div>

      {/* Date-Grouped Compact Ledger */}
      {groupedByDate.length === 0 ? (
        <div className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest px-4 py-8 text-center space-y-2">
          <p className="text-sm text-on-surface-variant">
            Tidak ada transaksi yang cocok dengan filter ini.
          </p>
          {hasActiveFilter ? (
            <button
              type="button"
              onClick={() => {
                setSelectedType("all");
                setSelectedCategoryId("all");
                setQuery("");
                setAllMonths(false);
                setSelectedMonth(initialMonth);
              }}
              className="rounded-full bg-surface-container-low px-3.5 py-1.5 text-xs font-semibold text-primary hover:bg-surface-container"
            >
              Reset filter
            </button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map((group) => (
            <section key={group.dateKey} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold text-on-surface-variant">
                  {group.label}
                </h2>
                {group.dayExpense > 0 ? (
                  <span className="font-mono text-[11px] font-medium text-on-surface-variant tabular-nums">
                    -{formatRupiah(group.dayExpense)}
                  </span>
                ) : null}
              </div>

              <ul className="divide-y divide-outline-variant/40 rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest overflow-hidden">
                {group.items.map((tx) => {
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
                        <div className="flex min-w-0 items-center gap-3">
                          <BankLeadingIcon
                            bankName={tx.bank_name}
                            source={tx.source}
                          />
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate text-sm font-medium text-on-surface">
                              {tx.merchant || "Transaksi"}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant">
                              <span>{categoryLabel}</span>
                              <span>·</span>
                              <span className="font-mono text-[11px] tabular-nums">
                                {formatTimeWIB(tx.occurred_at)}
                              </span>
                              <BankSourcePill
                                bankName={tx.bank_name}
                                source={tx.source}
                              />
                            </div>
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
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
