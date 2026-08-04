"use client";

import { useActionState, useMemo, useState } from "react";
import { ArrowRight, ArrowRightLeft } from "lucide-react";
import { createWalletTransfer, type TransferFormState } from "@/lib/actions/transfers";
import { formatShortDate, formatUGX } from "@/lib/format";
import type { Category, WalletTransfer } from "@/lib/types";

const initialState: TransferFormState = {};

export function TransferManager({
  categories,
  balances,
  transfers,
}: {
  categories: Category[];
  balances: Record<string, number>;
  transfers: WalletTransfer[];
}) {
  const [state, action, pending] = useActionState(createWalletTransfer, initialState);
  const [fromCat, setFromCat] = useState(
    categories.find((category) => category.key === "kasharts")?.key ??
      categories[0]?.key ?? ""
  );
  const defaultTo = categories.find((category) => category.key !== fromCat)?.key ?? "";
  const [toCat, setToCat] = useState(defaultTo);
  const [month, setMonth] = useState("");
  const labels = Object.fromEntries(categories.map((category) => [category.key, category.label]));
  const filtered = useMemo(
    () => transfers.filter((transfer) => !month || transfer.date.slice(0, 7) === month),
    [transfers, month]
  );

  if (categories.length < 2) {
    return (
      <div className="kash-card rounded-[1.75rem] p-6 text-center text-sm text-muted">
        Add at least two income categories before transferring money.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <form action={action} className="kash-card space-y-4 rounded-[1.75rem] p-5">
        <div className="flex items-center gap-2">
          <ArrowRightLeft size={17} className="text-gold" />
          <h2 className="text-sm font-semibold text-foreground">New transfer</h2>
        </div>
        <label className="block">
          <span className="mb-1 block text-xs text-muted">From wallet</span>
          <select name="from_cat" value={fromCat} onChange={(event) => {
            const next = event.target.value;
            setFromCat(next);
            if (toCat === next) setToCat(categories.find((category) => category.key !== next)?.key ?? "");
          }} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">
            {categories.map((category) => (
              <option key={category.id} value={category.key}>
                {category.label} — {formatUGX(balances[category.key] ?? 0)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-muted">To wallet</span>
          <select name="to_cat" value={toCat} onChange={(event) => setToCat(event.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">
            {categories.filter((category) => category.key !== fromCat).map((category) => (
              <option key={category.id} value={category.key}>{category.label}</option>
            ))}
          </select>
        </label>
        <input name="amount" type="number" min={1} required placeholder="Amount (UGX)" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" />
        <input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" />
        <input name="note" placeholder="Note (optional)" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" />
        {state.error && <p className="text-xs font-medium text-expense">{state.error}</p>}
        {state.message && <p className="text-xs font-medium text-income">{state.message}</p>}
        <button disabled={pending} className="h-11 w-full rounded-full bg-gold text-sm font-semibold text-ink disabled:opacity-60">
          {pending ? "Transferring…" : "Transfer money"}
        </button>
      </form>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="text-sm font-semibold text-foreground">Transfer history</h2>
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} aria-label="Transfer history month" className="rounded-xl border border-border bg-background px-2 py-2 text-xs" />
        </div>
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="kash-card rounded-2xl p-5 text-center text-sm text-muted">No transfers match this month.</div>
          ) : filtered.map((transfer) => (
            <div key={transfer.id} className="kash-card flex items-center gap-3 rounded-2xl p-4">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 truncate text-sm font-medium">
                  {labels[transfer.fromCat] ?? transfer.fromCat}
                  <ArrowRight size={13} className="shrink-0 text-gold" />
                  {labels[transfer.toCat] ?? transfer.toCat}
                </p>
                <p className="truncate text-xs text-muted">{transfer.note || formatShortDate(transfer.date)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-foreground">{formatUGX(transfer.amount)}</p>
                <p className="text-[10px] text-muted">{formatShortDate(transfer.date)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
