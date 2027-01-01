"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  PieChart,
  Plus,
  ReceiptText,
  Settings,
} from "lucide-react";

interface BottomNavProps {
  onOpenCatat: () => void;
  catatDisabled?: boolean;
}

const LEFT_ITEMS = [
  { href: "/", label: "Ringkasan", icon: Home },
  { href: "/transactions", label: "Transaksi", icon: ReceiptText },
] as const;

const RIGHT_ITEMS = [
  { href: "/budgets", label: "Budget", icon: PieChart },
  { href: "/settings", label: "Pengaturan", icon: Settings },
] as const;

export function BottomNav({
  onOpenCatat,
  catatDisabled = false,
}: BottomNavProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/60 bg-surface-container-lowest/95 backdrop-blur-sm"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {LEFT_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              title={label}
              className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-100 ease-out ${
                active
                  ? "bg-primary/12 text-primary"
                  : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.9} />
            </Link>
          );
        })}

        {/* Primary Action: Catat (icon-only pill button) */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenCatat}
            disabled={catatDisabled}
            aria-label="Catat transaksi"
            title="Catat transaksi"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm transition-transform duration-100 ease-out hover:bg-primary-container active:scale-95 disabled:opacity-50"
          >
            <Plus className="h-6 w-6" strokeWidth={2.5} />
          </button>
        </div>

        {RIGHT_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              title={label}
              className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-100 ease-out ${
                active
                  ? "bg-primary/12 text-primary"
                  : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.9} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
