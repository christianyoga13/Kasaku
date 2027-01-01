"use client";

import { useState, useTransition } from "react";
import { ArrowLeftRight, Check, MailWarning, X } from "lucide-react";
import {
  confirmReviewTransactionAction,
  ignoreFailedEmailAction,
  markTransactionAsTransferAction,
  resolveFailedEmailAction,
} from "@/app/actions/review";
import {
  formatRelativeDateWIB,
  formatRupiah,
  formatTimeWIB,
} from "@/lib/format";
import type { Category, FailedEmail, Transaction, TransactionType } from "@/lib/types";

interface ReviewQueueProps {
  needsReviewTransactions: Transaction[];
  failedEmails: FailedEmail[];
  categories: Category[];
}

export function ReviewQueue({
  needsReviewTransactions,
  failedEmails,
  categories,
}: ReviewQueueProps) {
  const [activeTab, setActiveTab] = useState<"transactions" | "emails">(
    needsReviewTransactions.length > 0 ? "transactions" : "emails"
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeCategories = categories.filter((c) => !c.is_archived);

  return (
    <div className="space-y-4">
      {/* Segmented Tabs */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("transactions")}
          className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors duration-100 ease-out tabular-nums ${
            activeTab === "transactions"
              ? "bg-primary text-on-primary"
              : "bg-surface-container-low text-on-surface-variant"
          }`}
        >
          Transaksi ({needsReviewTransactions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("emails")}
          className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors duration-100 ease-out tabular-nums ${
            activeTab === "emails"
              ? "bg-primary text-on-primary"
              : "bg-surface-container-low text-on-surface-variant"
          }`}
        >
          Email gagal ({failedEmails.length})
        </button>
      </div>

      {error ? (
        <p className="rounded-[12px] bg-error-container px-3 py-2 text-xs font-medium text-on-error-container">
          {error}
        </p>
      ) : null}

      {activeTab === "transactions" ? (
        needsReviewTransactions.length === 0 ? (
          <div className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest px-4 py-8 text-center">
            <p className="text-sm text-on-surface-variant">
              Semua transaksi otomatis sudah terkonfirmasi.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {needsReviewTransactions.map((tx) => (
              <ReviewTransactionCard
                key={tx.id}
                tx={tx}
                categories={activeCategories}
                isPending={isPending}
                onRun={(fn) => {
                  setError(null);
                  startTransition(async () => {
                    const res = await fn();
                    if (!res.ok) setError(res.error ?? "Gagal memproses.");
                  });
                }}
              />
            ))}
          </div>
        )
      ) : failedEmails.length === 0 ? (
        <div className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest px-4 py-8 text-center">
          <p className="text-sm text-on-surface-variant">
            Tidak ada email gagal terbaca.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {failedEmails.map((email) => (
            <FailedEmailCard
              key={email.id}
              email={email}
              categories={activeCategories}
              isPending={isPending}
              onRun={(fn) => {
                setError(null);
                startTransition(async () => {
                  const res = await fn();
                  if (!res.ok) setError(res.error ?? "Gagal memproses email.");
                });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewTransactionCard({
  tx,
  categories,
  isPending,
  onRun,
}: {
  tx: Transaction;
  categories: Category[];
  isPending: boolean;
  onRun: (fn: () => Promise<{ ok: boolean; error?: string }>) => void;
}) {
  const [type, setType] = useState<TransactionType>(tx.type);
  const [categoryId, setCategoryId] = useState<string>(tx.category_id ?? "");
  const [merchant, setMerchant] = useState<string>(tx.merchant);
  const [saveRule, setSaveRule] = useState<boolean>(true);

  const filteredCategories = categories.filter((c) =>
    type === "income" ? c.type === "income" : c.type === "expense"
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.set("id", tx.id);
        fd.set("type", type);
        fd.set("category_id", type === "transfer" ? "" : categoryId);
        fd.set("merchant", merchant);
        if (saveRule) fd.set("save_rule", "on");
        onRun(() => confirmReviewTransactionAction(fd));
      }}
      className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-on-surface-variant">
            {tx.bank_name ?? "Email"} · {formatRelativeDateWIB(tx.occurred_at)}{" "}
            <span className="font-mono tabular-nums">
              {formatTimeWIB(tx.occurred_at)}
            </span>
          </p>
          <p className="font-display text-lg font-bold text-on-surface tabular-nums">
            {formatRupiah(tx.amount, { type: tx.type })}
          </p>
        </div>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onRun(() => markTransactionAsTransferAction(tx.id))}
          className="inline-flex items-center gap-1 rounded-full bg-surface-container-low px-2.5 py-1 text-[11px] font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50"
        >
          <ArrowLeftRight className="h-3 w-3" />
          <span>Tandai Transfer</span>
        </button>
      </div>

      <input
        type="text"
        value={merchant}
        onChange={(e) => setMerchant(e.target.value)}
        placeholder="Nama merchant"
        className="h-9 w-full rounded-[10px] border border-outline-variant bg-surface-container-low px-3 text-xs text-on-surface outline-none focus:border-primary"
      />

      <div className="grid grid-cols-3 gap-1.5">
        {(["expense", "income", "transfer"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setType(t);
              setCategoryId("");
            }}
            className={`rounded-full py-1 text-[11px] font-semibold ${
              type === t
                ? "bg-primary text-on-primary"
                : "bg-surface-container-low text-on-surface-variant"
            }`}
          >
            {t === "expense" ? "Pengeluaran" : t === "income" ? "Pemasukan" : "Transfer"}
          </button>
        ))}
      </div>

      {type !== "transfer" ? (
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="h-9 w-full rounded-[10px] border border-outline-variant bg-surface-container-low px-3 text-xs text-on-surface outline-none focus:border-primary"
        >
          <option value="">Pilih kategori...</option>
          {filteredCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      ) : null}

      {type !== "transfer" ? (
        <label className="flex items-center gap-2 text-xs text-on-surface-variant">
          <input
            type="checkbox"
            checked={saveRule}
            onChange={(e) => setSaveRule(e.target.checked)}
            className="h-3.5 w-3.5 accent-primary"
          />
          <span>Simpan aturan merchant untuk email berikutnya</span>
        </label>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-primary text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50"
      >
        <Check className="h-3.5 w-3.5" />
        <span>Konfirmasi</span>
      </button>
    </form>
  );
}

function FailedEmailCard({
  email,
  categories,
  isPending,
  onRun,
}: {
  email: FailedEmail;
  categories: Category[];
  isPending: boolean;
  onRun: (fn: () => Promise<{ ok: boolean; error?: string }>) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const filteredCategories = categories.filter((c) =>
    type === "income" ? c.type === "income" : c.type === "expense"
  );

  return (
    <div className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-warning">
            <MailWarning className="h-3.5 w-3.5 shrink-0" />
            <p className="truncate text-xs font-semibold text-on-surface">
              {email.subject || "(Tanpa subjek)"}
            </p>
          </div>
          <p className="truncate text-[11px] text-on-surface-variant">
            {email.sender} · {formatRelativeDateWIB(email.received_at)}{" "}
            <span className="font-mono tabular-nums">
              {formatTimeWIB(email.received_at)}
            </span>
          </p>
        </div>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onRun(() => ignoreFailedEmailAction(email.id))}
          aria-label="Abaikan email"
          title="Abaikan email"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="rounded-[10px] bg-surface-container-low p-2.5 font-mono text-[11px] text-on-surface-variant whitespace-pre-wrap break-words">
        {expanded
          ? email.body_snippet
          : `${email.body_snippet.slice(0, 220)}${email.body_snippet.length > 220 ? "..." : ""}`}
      </p>

      {email.body_snippet.length > 220 ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-[11px] font-semibold text-primary hover:underline"
        >
          {expanded ? "Ringkas isi email" : "Lihat cuplikan lengkap"}
        </button>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData();
          fd.set("failed_email_id", email.id);
          fd.set("type", type);
          fd.set("amount", amount);
          fd.set("merchant", merchant);
          fd.set("category_id", type === "transfer" ? "" : categoryId);
          onRun(() => resolveFailedEmailAction(fd));
        }}
        className="space-y-2 pt-2 border-t border-outline-variant/40"
      >
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            inputMode="numeric"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="Nominal (Rp)"
            className="h-9 rounded-[10px] border border-outline-variant bg-surface-container-low px-3 text-xs text-on-surface tabular-nums outline-none focus:border-primary"
          />
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value as TransactionType);
              setCategoryId("");
            }}
            className="h-9 rounded-[10px] border border-outline-variant bg-surface-container-low px-2.5 text-xs text-on-surface outline-none focus:border-primary"
          >
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="Merchant"
            className="h-9 rounded-[10px] border border-outline-variant bg-surface-container-low px-3 text-xs text-on-surface outline-none focus:border-primary"
          />
          {type !== "transfer" ? (
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-9 rounded-[10px] border border-outline-variant bg-surface-container-low px-2.5 text-xs text-on-surface outline-none focus:border-primary"
            >
              <option value="">Kategori...</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center px-2 text-[11px] text-on-surface-variant">
              Tanpa kategori
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="h-9 w-full rounded-full bg-primary text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50"
        >
          Simpan sebagai transaksi
        </button>
      </form>
    </div>
  );
}
