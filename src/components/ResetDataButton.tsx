"use client";

import { resetAllData } from "@/lib/actions/auth";

export function ResetDataButton() {
  return (
    <form
      action={resetAllData}
      onSubmit={(e) => {
        if (
          !confirm(
            "This permanently deletes all entries, categories, budgets, bills, recurring rules, savings goals, wallet transfers, loans, MoMo Advance records, and receipts. Your account stays active. This can't be undone. Continue?"
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        className="flex h-12 w-full items-center justify-center rounded-full border border-expense text-sm font-semibold text-expense transition active:scale-[0.98]"
      >
        Delete all financial data
      </button>
    </form>
  );
}
