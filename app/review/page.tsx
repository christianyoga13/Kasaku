import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { io } from "next/cache";
import { AppShell } from "@/components/app-shell";
import { ReviewQueue } from "@/components/review-queue";
import { SetupBanner } from "@/components/setup-banner";
import { getReviewQueueData } from "@/lib/data";

async function ReviewContent() {
  await io();
  const {
    supabaseReady,
    categories,
    needsReviewTransactions,
    failedEmails,
  } = await getReviewQueueData();

  return (
    <AppShell categories={categories} supabaseReady={supabaseReady}>
      <header className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Kembali ke ringkasan"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-xs font-medium text-on-surface-variant">Koreksi</p>
          <h1 className="font-display text-xl font-bold tracking-tight text-on-surface">
            Perlu dicek
          </h1>
        </div>
      </header>

      {!supabaseReady ? <SetupBanner /> : null}

      <ReviewQueue
        needsReviewTransactions={needsReviewTransactions}
        failedEmails={failedEmails}
        categories={categories}
      />
    </AppShell>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-surface" />}>
      <ReviewContent />
    </Suspense>
  );
}
