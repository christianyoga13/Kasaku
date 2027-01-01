"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { BottomNav } from "@/components/bottom-nav";
import { CatatSheet } from "@/components/catat-sheet";
import type { Category, Transaction } from "@/lib/types";

interface CatatContextValue {
  openCreate: () => void;
  openEdit: (tx: Transaction) => void;
  syncShellData: (categories: Category[], supabaseReady: boolean) => void;
}

const CatatContext = createContext<CatatContextValue>({
  openCreate: () => {},
  openEdit: () => {},
  syncShellData: () => {},
});

export function useCatatSheet() {
  return useContext(CatatContext);
}

interface PersistentAppShellProps {
  children: ReactNode;
  initialSupabaseReady: boolean;
}

export function PersistentAppShell({
  children,
  initialSupabaseReady,
}: PersistentAppShellProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [supabaseReady, setSupabaseReady] = useState(initialSupabaseReady);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [sheetVersion, setSheetVersion] = useState(0);

  const openCreate = useCallback(() => {
    setEditingTx(null);
    setSheetVersion((v) => v + 1);
    setSheetOpen(true);
  }, []);

  const openEdit = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setSheetVersion((v) => v + 1);
    setSheetOpen(true);
  }, []);

  const syncShellData = useCallback(
    (nextCategories: Category[], nextReady: boolean) => {
      setCategories(nextCategories);
      setSupabaseReady(nextReady);
    },
    []
  );

  return (
    <CatatContext.Provider value={{ openCreate, openEdit, syncShellData }}>
      <div className="min-h-dvh bg-surface text-on-surface flex flex-col">
        <main className="mx-auto w-full max-w-md flex-1 px-4 pt-6 pb-24 space-y-6">
          {children}
        </main>
        <BottomNav onOpenCatat={openCreate} />
        {sheetOpen ? (
          <CatatSheet
            key={`${editingTx?.id ?? "new"}-${sheetVersion}`}
            open={sheetOpen}
            onClose={() => setSheetOpen(false)}
            categories={categories}
            editingTransaction={editingTx}
            supabaseReady={supabaseReady}
          />
        ) : null}
      </div>
    </CatatContext.Provider>
  );
}

/**
 * Lightweight client bridge used by pages inside app/(app)/ to keep
 * the persistent CatatSheet's categories list fresh without remounting BottomNav.
 */
export function ShellDataSync({
  categories,
  supabaseReady,
}: {
  categories: Category[];
  supabaseReady: boolean;
}) {
  const { syncShellData } = useCatatSheet();

  useEffect(() => {
    syncShellData(categories, supabaseReady);
  }, [categories, supabaseReady, syncShellData]);

  return null;
}
