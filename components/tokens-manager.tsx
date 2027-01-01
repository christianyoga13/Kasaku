"use client";

import { useState, useTransition } from "react";
import { Check, Copy, KeyRound, Plus, ShieldOff } from "lucide-react";
import {
  createApiTokenAction,
  revokeApiTokenAction,
} from "@/app/actions/tokens";
import { formatRelativeDateWIB, formatTimeWIB } from "@/lib/format";
import type { ApiToken, ApiTokenScope } from "@/lib/types";

interface TokensManagerProps {
  tokens: ApiToken[];
  supabaseReady: boolean;
}

const SCOPE_LABELS: Record<ApiTokenScope, { label: string; desc: string }> = {
  ingest: {
    label: "ingest",
    desc: "Google Apps Script (email bank & keep-alive)",
  },
  summary: {
    label: "summary",
    desc: "Widget Scriptable iOS (GET /summary)",
  },
  quick_add: {
    label: "quick_add",
    desc: "Apple Shortcut 'Catat' (POST /quick-add)",
  },
};

export function TokensManager({ tokens, supabaseReady }: TokensManagerProps) {
  const [name, setName] = useState("");
  const [scope, setScope] = useState<ApiTokenScope>("ingest");
  const [newToken, setNewToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleCreate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNewToken(null);

    const fd = new FormData();
    fd.set("name", name);
    fd.set("scope", scope);

    startTransition(async () => {
      const res = await createApiTokenAction(fd);
      if (!res.ok) {
        setError(res.error ?? "Gagal membuat token.");
        return;
      }
      setName("");
      setNewToken(res.token ?? null);
      setCopied(false);
    });
  };

  const handleCopy = async () => {
    if (!newToken) return;
    await navigator.clipboard.writeText(newToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Create Token Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-4 space-y-3"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="token-name"
            className="block text-xs font-medium text-on-surface-variant"
          >
            Nama token
          </label>
          <input
            id="token-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Gmail Apps Script"
            className="h-10 w-full rounded-[12px] border border-outline-variant bg-surface-container-low px-3 text-sm text-on-surface outline-none focus:border-primary"
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-on-surface-variant">
            Scope akses
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(["ingest", "summary", "quick_add"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={`rounded-full px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors duration-100 ease-out ${
                  scope === s
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-low text-on-surface-variant"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-on-surface-variant">
            {SCOPE_LABELS[scope].desc}
          </p>
        </div>

        {error ? (
          <p className="rounded-[10px] bg-error-container px-3 py-2 text-xs font-medium text-on-error-container">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isPending || !supabaseReady}
          className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-primary text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Buat token baru</span>
        </button>
      </form>

      {/* One-time reveal box */}
      {newToken ? (
        <section className="rounded-[16px] border border-success/40 bg-success-container p-4 space-y-2">
          <p className="text-xs font-semibold text-on-success-container">
            Salin token sekarang — hanya ditampilkan sekali!
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded-[10px] bg-surface-container-lowest px-3 py-2 font-mono text-[11px] text-on-surface">
              {newToken}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Salin token"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success text-on-success"
            >
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        </section>
      ) : null}

      {/* Existing Tokens */}
      <section className="space-y-2.5">
        <h2 className="font-display text-base font-semibold text-on-surface">
          Daftar token
        </h2>
        {tokens.length === 0 ? (
          <div className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest px-4 py-6 text-center text-xs text-on-surface-variant">
            Belum ada token API dibuat.
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant/40 rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest overflow-hidden">
            {tokens.map((token) => {
              const revoked = Boolean(token.revoked_at);
              return (
                <li
                  key={token.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <p
                        className={`truncate text-sm font-medium ${
                          revoked
                            ? "line-through text-on-surface-variant"
                            : "text-on-surface"
                        }`}
                      >
                        {token.name}
                      </p>
                      <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono text-[10px] font-medium text-on-surface-variant">
                        {token.scope}
                      </span>
                    </div>
                    <p className="text-[11px] text-on-surface-variant">
                      {revoked
                        ? "Dicabut"
                        : token.last_used_at
                          ? `Terakhir dipakai ${formatRelativeDateWIB(token.last_used_at)} ${formatTimeWIB(token.last_used_at)}`
                          : "Belum pernah dipakai"}
                    </p>
                  </div>

                  {!revoked ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        setError(null);
                        startTransition(async () => {
                          const res = await revokeApiTokenAction(token.id);
                          if (!res.ok) setError(res.error ?? "Gagal mencabut token.");
                        });
                      }}
                      aria-label="Cabut token"
                      title="Cabut token"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-error hover:bg-error-container disabled:opacity-50"
                    >
                      <ShieldOff className="h-4 w-4" />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
