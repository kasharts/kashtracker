"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { X, Settings2, Repeat, Smartphone, ChevronDown, Paperclip } from "lucide-react";
import { parseMomoSms } from "@/lib/momo";
import type { Category, EntryTag, EntryType, RecurringFrequency } from "@/lib/types";
import { formatUGX } from "@/lib/format";

function SubmitButton({ pending }: { pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-12 w-full items-center justify-center rounded-full bg-gold text-sm font-semibold text-ink transition active:scale-[0.98] disabled:opacity-60"
    >
      {pending ? "Saving…" : "Save entry"}
    </button>
  );
}

export function AddEntryForm({
  categories,
  initialType = "expense",
  walletByCat,
}: {
  categories: Category[];
  initialType?: EntryType;
  walletByCat: Record<string, number>;
}) {
  const router = useRouter();
  const [type, setType] = useState<EntryType>(initialType);
  const [tag, setTag] = useState<EntryTag>("Personal");
  const [recurring, setRecurring] = useState(false);
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [catKey, setCatKey] = useState("");

  const [showMomoPaste, setShowMomoPaste] = useState(false);
  const [momoText, setMomoText] = useState("");
  const [momoError, setMomoError] = useState<string | null>(null);

  const [receiptName, setReceiptName] = useState<string | null>(null);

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
    incomeCategories.find((category) => category.key === "kasharts")?.key ??
    incomeCategories[0]?.key ??
    "";

  // Keep the selected category valid whenever the type changes (toggle or
  // MoMo parse) — prefer a "momo" category for expenses if one exists.
  function defaultCategoryKey(nextType: EntryType) {
    const options = categories
      .filter((category) => category.type === nextType)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return (
      options.find((category) => category.key === "momo")?.key ??
      options[0]?.key ??
      ""
    );
  }

  const selectedCatKey = categoryOptions.some(
    (category) => category.key === catKey
  )
    ? catKey
    : defaultCategoryKey(type);

  function handleParseMomo() {
    setMomoError(null);
    const parsed = parseMomoSms(momoText);
    if (!parsed) {
      setMomoError("Couldn't find an amount in that message. Try pasting the full SMS.");
      return;
    }
    setType(parsed.type);
    setCatKey(defaultCategoryKey(parsed.type));
    setAmount(String(parsed.amount));
    setNote(parsed.note);
    setDate(parsed.date);
    setShowMomoPaste(false);
    setMomoText("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setSaveError(null);
    try {
      const response = await fetch("/api/entries", {
        method: "POST",
        body: new FormData(event.currentTarget),
      });
      const result = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setSaveError(
          result?.error ?? "The entry could not be saved. Please try again."
        );
        return;
      }

      router.replace("/");
    } catch {
      setSaveError("Check your connection and try saving again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end bg-black/70">
      <div className="kash-card mx-auto max-h-[94dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[2.25rem] p-6 pb-8">
        <div className="sticky -top-6 z-10 -mx-6 -mt-6 mb-5 flex items-center justify-between border-b border-white/5 bg-surface/95 px-6 pb-4 pt-6">
          <h1 className="text-lg font-semibold text-foreground">Add entry</h1>
          <Link
            href="/"
            prefetch={false}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink"
          >
            <X size={18} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setShowMomoPaste((v) => !v)}
          className="mb-4 flex w-full items-center justify-between rounded-2xl border border-dashed border-border bg-white/4 px-4 py-3 text-left"
        >
          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Smartphone size={15} className="text-muted" />
            Paste a Mobile Money SMS
          </span>
          <ChevronDown
            size={16}
            className={`text-muted transition ${showMomoPaste ? "rotate-180" : ""}`}
          />
        </button>

        {showMomoPaste && (
          <div className="mb-4 space-y-2 rounded-xl border border-border bg-background p-3">
            <textarea
              value={momoText}
              onChange={(e) => setMomoText(e.target.value)}
              rows={3}
              placeholder="You have received UGX 50,000 from JOHN DOE on 21/07/2026..."
              className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
            />
            {momoError && (
              <p className="text-xs font-medium text-expense">{momoError}</p>
            )}
            <button
              type="button"
              onClick={handleParseMomo}
              className="flex h-9 w-full items-center justify-center rounded-lg bg-ink text-xs font-semibold text-white"
            >
              Parse &amp; fill form
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex rounded-full bg-white/5 p-1 ring-1 ring-border">
            {(["expense", "income"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setCatKey(defaultCategoryKey(t));
                }}
                className={`flex-1 rounded-full py-2 text-sm font-medium capitalize transition ${
                  type === t
                    ? t === "income"
                      ? "bg-income text-ink"
                      : "bg-expense text-ink"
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
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full rounded-2xl border border-border bg-white/5 px-4 py-3 text-base font-semibold text-foreground outline-none focus:ring-2 focus:ring-gold"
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
                    {category.label} — {formatUGX(walletByCat[category.key] ?? 0)} available
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-muted">
                This expense will reduce the selected wallet balance.
              </p>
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
            {categoryOptions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-background px-4 py-3 text-xs text-muted">
                No {type} categories yet.{" "}
                <Link href="/categories" className="font-medium text-gold">
                  Add one
                </Link>
                .
              </p>
            ) : (
              <select
                name="cat"
                required
              value={selectedCatKey}
                onChange={(e) => setCatKey(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
              >
                {categoryOptions.map((c) => (
                  <option key={c.id} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              Note
            </label>
            <input
              type="text"
              name="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What was this for?"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted">
              <Paperclip size={12} />
              Receipt (optional)
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-border bg-background px-4 py-3 text-sm text-muted">
              <span className="truncate">
                {receiptName ?? "Attach a photo or PDF"}
              </span>
              <span className="shrink-0 text-xs font-medium text-gold">
                {receiptName ? "Change" : "Browse"}
              </span>
              <input
                type="file"
                name="receipt"
                accept="image/*,application/pdf"
                onChange={(e) => setReceiptName(e.target.files?.[0]?.name ?? null)}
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
                value={date}
                onChange={(e) => setDate(e.target.value)}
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

          <div className="rounded-xl border border-border bg-background p-3">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                name="recurring"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="h-4 w-4 accent-gold"
              />
              <Repeat size={14} className="text-muted" />
              Repeat this entry
            </label>
            {recurring && (
              <div className="mt-3 flex rounded-full bg-surface p-1 ring-1 ring-border">
                {(["weekly", "monthly"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFrequency(f)}
                    className={`flex-1 rounded-full py-1.5 text-xs font-medium capitalize transition ${
                      frequency === f ? "bg-ink text-white" : "text-muted"
                    }`}
                  >
                    {f}
                  </button>
                ))}
                <input type="hidden" name="frequency" value={frequency} />
              </div>
            )}
          </div>

          {saveError && (
            <p
              role="alert"
              aria-live="polite"
              className="rounded-xl bg-expense/10 px-3 py-2 text-xs font-medium text-expense"
            >
              {saveError}
            </p>
          )}

          <SubmitButton pending={saving} />
        </form>
      </div>
    </div>
  );
}
