import { PenLine, Zap } from "lucide-react";
import type { TransactionSource } from "@/lib/types";

interface BankVisual {
  short: string;
  bgClass: string;
  textClass: string;
}

function getBankVisual(bankName: string): BankVisual {
  const lower = bankName.toLowerCase();
  if (lower.includes("bca digital") || lower === "blu") {
    return {
      short: "blu",
      bgClass: "bg-sky-500/15",
      textClass: "text-sky-700 dark:text-sky-300",
    };
  }
  if (lower.includes("bca")) {
    return {
      short: "BCA",
      bgClass: "bg-blue-600/15",
      textClass: "text-blue-700 dark:text-blue-300",
    };
  }
  if (lower.includes("wondr") || lower.includes("bni")) {
    return {
      short: "BNI",
      bgClass: "bg-teal-600/15",
      textClass: "text-teal-700 dark:text-teal-300",
    };
  }
  if (lower.includes("jago")) {
    return {
      short: "JG",
      bgClass: "bg-amber-500/20",
      textClass: "text-amber-800 dark:text-amber-300",
    };
  }
  if (lower.includes("mandiri")) {
    return {
      short: "MDR",
      bgClass: "bg-indigo-600/15",
      textClass: "text-indigo-700 dark:text-indigo-300",
    };
  }
  if (lower.includes("seabank")) {
    return {
      short: "SB",
      bgClass: "bg-orange-500/15",
      textClass: "text-orange-700 dark:text-orange-300",
    };
  }
  if (lower.includes("bri")) {
    return {
      short: "BRI",
      bgClass: "bg-blue-700/15",
      textClass: "text-blue-800 dark:text-blue-300",
    };
  }
  if (lower.includes("gopay")) {
    return {
      short: "GP",
      bgClass: "bg-emerald-600/15",
      textClass: "text-emerald-700 dark:text-emerald-300",
    };
  }
  if (lower.includes("ovo")) {
    return {
      short: "OVO",
      bgClass: "bg-purple-600/15",
      textClass: "text-purple-700 dark:text-purple-300",
    };
  }
  if (lower.includes("dana")) {
    return {
      short: "DN",
      bgClass: "bg-sky-600/15",
      textClass: "text-sky-700 dark:text-sky-300",
    };
  }
  if (lower.includes("shopee")) {
    return {
      short: "SP",
      bgClass: "bg-orange-600/15",
      textClass: "text-orange-700 dark:text-orange-300",
    };
  }

  const initials = bankName
    .trim()
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 3);

  return {
    short: initials || "BNK",
    bgClass: "bg-surface-container",
    textClass: "text-on-surface-variant",
  };
}

export function BankLeadingIcon({
  bankName,
  source,
}: {
  bankName: string | null;
  source: TransactionSource;
}) {
  if (bankName && bankName.trim()) {
    const visual = getBankVisual(bankName);
    return (
      <span
        aria-label={bankName}
        title={bankName}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] font-display text-[10px] font-bold tracking-tight ${visual.bgClass} ${visual.textClass}`}
      >
        {visual.short}
      </span>
    );
  }

  return (
    <span
      aria-label={source === "shortcut" ? "Catat" : "Manual"}
      title={source === "shortcut" ? "Catat" : "Manual"}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-surface-container-low text-on-surface-variant"
    >
      {source === "shortcut" ? (
        <Zap className="h-4 w-4" />
      ) : (
        <PenLine className="h-4 w-4" />
      )}
    </span>
  );
}

export function BankSourcePill({
  bankName,
  source,
}: {
  bankName: string | null;
  source: TransactionSource;
}) {
  const label =
    bankName && bankName.trim()
      ? bankName
      : source === "shortcut"
        ? "Catat"
        : source === "email"
          ? "Email"
          : "Manual";

  return (
    <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
      {label}
    </span>
  );
}
