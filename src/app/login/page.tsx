"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  signInWithPassword,
  signUpWithPassword,
  signInWithMagicLink,
  type AuthState,
} from "./actions";

const initialState: AuthState = {};

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-12 w-full items-center justify-center rounded-full bg-gold text-sm font-semibold text-ink transition active:scale-[0.98] disabled:opacity-60"
    >
      {pending ? "Please wait…" : children}
    </button>
  );
}

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup" | "magic">("signin");

  const [signInState, signInAction] = useActionState(
    signInWithPassword,
    initialState
  );
  const [signUpState, signUpAction] = useActionState(
    signUpWithPassword,
    initialState
  );
  const [magicState, magicAction] = useActionState(
    signInWithMagicLink,
    initialState
  );

  const state =
    mode === "signin" ? signInState : mode === "signup" ? signUpState : magicState;
  const action =
    mode === "signin" ? signInAction : mode === "signup" ? signUpAction : magicAction;

  return (
    <main className="flex min-h-dvh flex-1 flex-col justify-center px-6 py-12">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-xl font-bold text-ink shadow-xl shadow-black/20">
          K
        </div>
        <h1 className="text-xl font-semibold text-foreground">Kash Tracker</h1>
        <p className="mt-1 text-sm text-muted">
          Sign in to see your income and spending.
        </p>
      </div>

      <div className="mb-6 flex rounded-full bg-white/5 p-1 ring-1 ring-border">
        {(
          [
            { key: "signin", label: "Sign in" },
            { key: "signup", label: "Sign up" },
            { key: "magic", label: "Magic link" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setMode(tab.key)}
            className={`flex-1 rounded-full py-2 text-xs font-medium transition ${
              mode === tab.key ? "bg-white text-ink" : "text-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form action={action} className="kash-card space-y-3 rounded-[1.75rem] p-5">
        <div>
          <label htmlFor="email" className="mb-1 block text-xs font-medium text-muted">
            Email
          </label>
          <input
            id="email"
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className="w-full rounded-2xl border border-border bg-white/5 px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
          />
        </div>

        {mode !== "magic" && (
          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-medium text-muted">
              Password
            </label>
            <input
              id="password"
              type="password"
              name="password"
              required
              minLength={6}
              placeholder="••••••••"
              className="w-full rounded-2xl border border-border bg-white/5 px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
            />
          </div>
        )}

        {state.error && (
          <p className="text-xs font-medium text-expense">{state.error}</p>
        )}
        {state.message && (
          <p className="text-xs font-medium text-income">{state.message}</p>
        )}

        <SubmitButton>
          {mode === "signin"
            ? "Sign in"
            : mode === "signup"
            ? "Create account"
            : "Send magic link"}
        </SubmitButton>
      </form>
    </main>
  );
}
