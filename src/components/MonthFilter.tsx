import { monthLabel } from "@/lib/date-filter";

export function MonthFilter({ month }: { month: string }) {
  return (
    <form
      method="get"
      className="kash-card flex items-end gap-2 rounded-2xl p-3"
    >
      <label className="min-w-0 flex-1">
        <span className="mb-1 block text-[10px] uppercase tracking-wide text-muted">
          Viewing month
        </span>
        <input
          type="month"
          name="month"
          defaultValue={month}
          aria-label="Viewing month"
          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
        />
      </label>
      <button
        type="submit"
        className="h-10 shrink-0 rounded-xl bg-gold px-4 text-xs font-semibold text-ink"
      >
        Apply
      </button>
      <span className="sr-only">{monthLabel(month)}</span>
    </form>
  );
}
