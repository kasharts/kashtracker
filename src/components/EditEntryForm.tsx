"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { X, Trash2, Settings2, Paperclip } from "lucide-react";
import { updateEntry, deleteEntry, type EntryFormState } from "@/lib/actions/entries";
import type { Category, Entry, EntryType, EntryTag } from "@/lib/types";
import { formatUGX } from "@/lib/format";

const initialState: EntryFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-12 w-full items-center justify-center rounded-full bg-gold text-sm font-semibold text-ink transition active:scale-[0.98] disabled:opacity-60"
    >
      {pending ? "Saving…" : "Save changes"}
    </button>
  );
}

export function EditEntryForm({
  entry,
  categories,
  receiptUrl,
  walletByCat,
}: {
  entry: Entry;
  categories: Category[];
  receiptUrl: string | null;
  walletByCat: Record<string, number>;
}) {
  const [type, setType] = useState<EntryType>(entry.type);
  const [tag, setTag] = useState<EntryTag>(entry.tag);
  const updateWithId = updateEntry.bind(null, entry.id);
  const [state, action] = useActionState(updateWithId, initialState);

  const [receiptName, setReceiptName] = useState<string | null>(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);

  const categoryOptions = useMemo(
    () =>
      categories
        .filter((c) => c.type === type)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [categories, type]
  );
  const incomeCategories = useMemo(
    () =>
      categories
        .filter((category) => category.type === "income")
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );
  const defaultSourceCat =
    entry.sourceCat ??
    incomeCategories.find((category) => category.key === "kasharts")?.key ??
    incomeCategories[0]?.key ??
    "";

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end bg-black/70">
      <div className="kash-card mx-auto max-h-[94dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[2.25rem] p-6 pb-8">
        <div className="sticky -top-6 z-10 -mx-6 -mt-6 mb-5 flex items-center justify-between border-b border-white/5 bg-surface/95 px-6 pb-4 pt-6">
          <h1 className="text-lg font-semibold text-foreground">Edit entry</h1>
          <Link
            href="/history"
            prefetch={false}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink"
          >
            <X size={18} />
          </Link>
        </div>

        <form action={action} className="space-y-4">
          <div className="flex rounded-full bg-background p-1 ring-1 ring-border">
            {(["expense", "income"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 rounded-full py-2 text-sm font-medium capitalize transition ${
                  type === t
                    ? t === "income"
                      ? "bg-income text-ink"
                      : "bg-expense text-white"
                    : "text-muted"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input type="hidden" name="type" value={type} />

          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              Amount (UGX)
            </label>
            <input
              type="number"
              name="amount"
              inputMode="numeric"
              min={1}
              required
              defaultValue={entry.amount}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base font-semibold text-foreground outline-none focus:ring-2 focus:ring-gold"
            />
          </div>

          {type === "expense" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Pay from income wallet
              </label>
              <select
                name="source_cat"
                required
                defaultValue={defaultSourceCat}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
              >
                {incomeCategories.map((category) => (
                  <option key={category.id} value={category.key}>
                    {category.label} — {formatUGX(
                      (walletByCat[category.key] ?? 0) +
                        (entry.type === "expense" && entry.sourceCat === category.key
                          ? entry.amount
                          : 0)
                    )} available for this edit
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-xs font-medium text-muted">
                Category
              </label>
              <Link
                href="/categories"
                className="flex items-center gap-1 text-xs font-medium text-gold"
              >
                <Settings2 size={12} />
                Manage
              </Link>
            </div>
            <select
              name="cat"
              required
              defaultValue={entry.cat}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
            >
              {categoryOptions.map((c) => (
                <option key={c.id} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              Note
            </label>
            <input
              type="text"
              name="note"
              defaultValue={entry.note}
              placeholder="What was this for?"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted">
              <Paperclip size={12} />
              Receipt
            </label>

            {receiptUrl && !removeReceipt && !receiptName && (
              <div className="mb-2 flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm">
                <a
                  href={receiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate font-medium text-gold"
                >
                  View current receipt
                </a>
                <button
                  type="button"
                  onClick={() => setRemoveReceipt(true)}
                  className="shrink-0 text-xs font-medium text-expense"
                >
                  Remove
                </button>
              </div>
            )}

            {removeReceipt && (
              <div className="mb-2 flex items-center justify-between rounded-xl border border-dashed border-expense/40 bg-background px-4 py-3 text-xs text-expense">
                <span>Receipt will be removed on save.</span>
                <button
                  type="button"
                  onClick={() => setRemoveReceipt(false)}
                  className="font-medium underline"
                >
                  Undo
                </button>
              </div>
            )}
            <input type="hidden" name="remove_receipt" value={removeReceipt ? "on" : ""} />

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-border bg-background px-4 py-3 text-sm text-muted">
              <span className="truncate">
                {receiptName ?? (receiptUrl ? "Replace receipt" : "Attach a photo or PDF")}
              </span>
              <span className="shrink-0 text-xs font-medium text-gold">
                {receiptName ? "Change" : "Browse"}
              </span>
              <input
                type="file"
                name="receipt"
                accept="image/*,application/pdf"
                onChange={(e) => {
                  setReceiptName(e.target.files?.[0]?.name ?? null);
                  if (e.target.files?.[0]) setRemoveReceipt(false);
                }}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid min-w-0 grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-medium text-muted">
                Date
              </label>
              <input
                type="date"
                name="date"
                defaultValue={entry.date}
                required
                className="min-w-0 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-medium text-muted">
                Tag
              </label>
              <div className="flex rounded-xl bg-background p-1 ring-1 ring-border">
                {(["Personal", "Business"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTag(t)}
                    className={`flex-1 rounded-lg py-2.5 text-xs font-medium transition ${
                      tag === t ? "bg-business text-white" : "text-muted"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <input type="hidden" name="tag" value={tag} />
            </div>
          </div>

          {state.error && (
            <p className="text-xs font-medium text-expense">{state.error}</p>
          )}

          <SubmitButton />
        </form>

        <form
          action={deleteEntry.bind(null, entry.id)}
          onSubmit={(e) => {
            if (!confirm("Delete this entry? This can't be undone.")) {
              e.preventDefault();
            }
          }}
          className="mt-3"
        >
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-expense text-sm font-semibold text-expense transition active:scale-[0.98]"
          >
            <Trash2 size={16} />
            Delete entry
          </button>
        </form>
      </div>
    </div>
  );
}
