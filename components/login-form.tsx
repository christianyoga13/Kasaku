"use client";

import { useActionState, useState } from "react";
import {
  signInAction,
  signUpAction,
  type AuthActionState,
} from "@/app/actions/auth";

const INITIAL_STATE: AuthActionState = {};

export function LoginForm({ supabaseReady }: { supabaseReady: boolean }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [signInState, signInFormAction, signInPending] = useActionState(
    signInAction,
    INITIAL_STATE
  );
  const [signUpState, signUpFormAction, signUpPending] = useActionState(
    signUpAction,
    INITIAL_STATE
  );

  const state = mode === "signin" ? signInState : signUpState;
  const formAction = mode === "signin" ? signInFormAction : signUpFormAction;
  const isPending = mode === "signin" ? signInPending : signUpPending;

  return (
    <div className="rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-5 space-y-5">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors duration-100 ease-out ${
            mode === "signin"
              ? "bg-primary text-on-primary"
              : "bg-surface-container-low text-on-surface-variant"
          }`}
        >
          Masuk
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors duration-100 ease-out ${
            mode === "signup"
              ? "bg-primary text-on-primary"
              : "bg-surface-container-low text-on-surface-variant"
          }`}
        >
          Daftar
        </button>
      </div>

      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="auth-email"
            className="block text-xs font-medium text-on-surface-variant"
          >
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="nama@email.com"
            className="w-full rounded-[12px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="auth-password"
            className="block text-xs font-medium text-on-surface-variant"
          >
            Kata sandi
          </label>
          <input
            id="auth-password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            placeholder="Minimal 6 karakter"
            className="w-full rounded-[12px] border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary"
          />
        </div>

        {state.error ? (
          <p className="rounded-[12px] bg-error-container px-3 py-2 text-xs font-medium text-on-error-container">
            {state.error}
          </p>
        ) : null}

        {state.message ? (
          <p className="rounded-[12px] bg-success-container px-3 py-2 text-xs font-medium text-on-success-container">
            {state.message}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isPending || !supabaseReady}
          className="h-11 w-full rounded-full bg-primary px-5 text-sm font-semibold text-on-primary transition-colors duration-100 ease-out hover:bg-primary-container disabled:opacity-50"
        >
          {isPending
            ? "Memproses..."
            : mode === "signin"
              ? "Masuk ke Kasaku"
              : "Buat akun"}
        </button>
      </form>
    </div>
  );
}
