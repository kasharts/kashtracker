"use client";

import { resetAllData } from "@/lib/actions/auth";

export function ResetDataButton() {
  return (
    <form
      action={resetAllData}
      onSubmit={(e) => {
        if (
          !confirm(
            "This deletes every income and expense entry you've logged. This can't be undone. Continue?"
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
        Reset all data
      </button>
    </form>
  );
}
