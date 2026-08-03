"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page rendering failed", error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <section className="kash-card max-w-sm rounded-[1.75rem] p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-expense/15 text-expense">
          <TriangleAlert size={22} />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-foreground">
          Your financial data couldn&apos;t be loaded
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Nothing was changed. Check your connection and try again. If this
          continues, share the reference below when requesting support.
        </p>
        {error.digest && (
          <p className="mt-3 break-all text-[10px] text-white/35">
            Reference: {error.digest}
          </p>
        )}
        <button
          type="button"
          onClick={reset}
          className="mt-5 h-11 w-full rounded-full bg-white text-sm font-semibold text-ink"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
