import { formatRupiah, type TransactionType } from "@/lib/format";

interface SampleTransaction {
  id: string;
  merchant: string;
  category: string;
  type: TransactionType;
  amount: number;
  time: string;
  source: "Email" | "Catat" | "Manual";
}

const SAMPLE_TRANSACTIONS: SampleTransaction[] = [
  {
    id: "1",
    merchant: "Kopi Kenangan",
    category: "Makan",
    type: "expense",
    amount: 45000,
    time: "14:20",
    source: "Email",
  },
  {
    id: "2",
    merchant: "Warteg Bahari",
    category: "Makan",
    type: "expense",
    amount: 25000,
    time: "12:15",
    source: "Catat",
  },
  {
    id: "3",
    merchant: "Top Up GoPay",
    category: "Transfer",
    type: "transfer",
    amount: 200000,
    time: "09:40",
    source: "Email",
  },
  {
    id: "4",
    merchant: "Gaji Bulanan",
    category: "Pemasukan",
    type: "income",
    amount: 12000000,
    time: "08:00",
    source: "Email",
  },
];

export default function Home() {
  const monthlyBalance = 9550000;
  const todayExpense = 70000;
  const dailyLimit = 150000;
  const dailyRemaining = dailyLimit - todayExpense;
  const monthlyBudgetRemaining = 2550000;

  return (
    <div className="min-h-dvh bg-surface text-on-surface flex flex-col">
      <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-24 space-y-6">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-on-surface-variant">
              Kasaku · Sprint 0
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-on-surface">
              Ringkasan bulan ini
            </h1>
          </div>
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            Pratinjau UI
          </span>
        </header>

        {/* Primary Balance Card (Tonal Layer: surface-container-lowest) */}
        <section className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-5 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-on-surface-variant">
              Saldo bulan ini
            </p>
            <p className="font-display text-[30px] leading-[36px] font-bold tracking-tight text-primary tabular-nums">
              {formatRupiah(monthlyBalance)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-outline-variant/40">
            <div className="rounded-[12px] bg-surface-container-low p-3 space-y-1">
              <p className="text-xs text-on-surface-variant">
                Pengeluaran hari ini
              </p>
              <p className="font-display text-base font-semibold text-on-surface tabular-nums">
                {formatRupiah(todayExpense)}
              </p>
              <p className="text-xs text-on-surface-variant tabular-nums">
                Sisa batas hari ini {formatRupiah(dailyRemaining)}
              </p>
            </div>
            <div className="rounded-[12px] bg-surface-container-low p-3 space-y-1">
              <p className="text-xs text-on-surface-variant">
                Sisa budget bulan ini
              </p>
              <p className="font-display text-base font-semibold text-success tabular-nums">
                {formatRupiah(monthlyBudgetRemaining)}
              </p>
              <p className="text-xs text-on-surface-variant">
                Batas harian {formatRupiah(dailyLimit)}
              </p>
            </div>
          </div>
        </section>

        {/* Needs Review Notice */}
        <section className="rounded-[12px] border border-warning/30 bg-warning-container px-4 py-3 flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-on-warning-container">
              Perlu dicek
            </p>
            <p className="text-xs text-on-warning-container/80">
              Lengkapi audit email bank & koneksi Supabase di Sprint 1.
            </p>
          </div>
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-warning px-2 text-xs font-semibold text-on-warning tabular-nums">
            0
          </span>
        </section>

        {/* Compact Ledger Preview */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-on-surface">
              Transaksi terakhir
            </h2>
            <span className="text-xs font-medium text-on-surface-variant">
              Hari ini
            </span>
          </div>

          <ul className="divide-y divide-outline-variant/40 rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest overflow-hidden">
            {SAMPLE_TRANSACTIONS.map((tx) => {
              const amountColor =
                tx.type === "income"
                  ? "text-success"
                  : tx.type === "transfer"
                    ? "text-on-surface-variant"
                    : "text-on-surface";

              return (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-on-surface">
                      {tx.merchant}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                      <span>{tx.category}</span>
                      <span>·</span>
                      <span className="font-mono text-[11px] tabular-nums">
                        {tx.time}
                      </span>
                      <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-medium">
                        {tx.source}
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
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      {/* Bottom Navigation Preview */}
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 border-t border-outline-variant/60 bg-surface-container-lowest/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
          <span className="text-xs font-semibold text-primary">Ringkasan</span>
          <span className="text-xs font-medium text-on-surface-variant">
            Transaksi
          </span>
          <button
            type="button"
            disabled
            className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-on-primary shadow-sm opacity-90"
          >
            Catat
          </button>
          <span className="text-xs font-medium text-on-surface-variant">
            Budget
          </span>
          <span className="text-xs font-medium text-on-surface-variant">
            Pengaturan
          </span>
        </div>
      </nav>
    </div>
  );
}
