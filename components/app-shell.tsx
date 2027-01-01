"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { CatatSheet } from "@/components/catat-sheet";
import type { Category, Transaction } from "@/lib/types";

interface CatatContextValue {
  openCreate: () => void;
  openEdit: (tx: Transaction) => void;
}

const CatatContext = createContext<CatatContextValue>({
  openCreate: () => {},
  openEdit: () => {},
});

export function useCatatSheet() {
  return useContext(CatatContext);
}

interface AppShellProps {
  children: ReactNode;
  categories: Category[];
  supabaseReady: boolean;
}

export function AppShell({
  children,
  categories,
  supabaseReady,
}: AppShellProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [sheetVersion, setSheetVersion] = useState(0);

  const openCreate = () => {
    setEditingTx(null);
    setSheetVersion((v) => v + 1);
    setSheetOpen(true);
  };

  const openEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setSheetVersion((v) => v + 1);
    setSheetOpen(true);
  };

  return (
    <CatatContext.Provider value={{ openCreate, openEdit }}>
      <div className="min-h-dvh bg-surface text-on-surface flex flex-col">
        <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-24 space-y-6">
          {children}
        </main>
        <BottomNav onOpenCatat={openCreate} />
        <CatatSheet
          key={`${editingTx?.id ?? "new"}-${sheetVersion}`}
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          categories={categories}
          editingTransaction={editingTx}
          supabaseReady={supabaseReady}
        />
      </div>
    </CatatContext.Provider>
  );
}
