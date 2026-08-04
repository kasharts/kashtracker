"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Search, X } from "lucide-react";
import type { Category, Entry, EntryTag, EntryType } from "@/lib/types";
import { categoryMeta } from "@/lib/categories";
import { EntryRow } from "@/components/EntryRow";
import { groupLabelForDate } from "@/lib/format";
import { formatUGX } from "@/lib/format";

type TypeFilter = "all" | EntryType;
type TagFilter = "all" | EntryTag;

export function HistoryList({
  entries,
  categoriesByTypeKey,
}: {
  entries: Entry[];
  categoriesByTypeKey: Record<string, Category>;
}) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [tagFilter, setTagFilter] = useState<TagFilter>("all");
  const [month, setMonth] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (typeFilter !== "all" && e.type !== typeFilter) return false;
      if (tagFilter !== "all" && e.tag !== tagFilter) return false;
      if (month && e.date.slice(0, 7) !== month) return false;
      if (!month && dateFrom && e.date < dateFrom) return false;
      if (!month && dateTo && e.date > dateTo) return false;
      if (!q) return true;
      const label = categoryMeta(e, categoriesByTypeKey).label.toLowerCase();
      return e.note.toLowerCase().includes(q) || label.includes(q);
    });
  }, [
    entries,
    query,
    typeFilter,
    tagFilter,
    month,
    dateFrom,
    dateTo,
    categoriesByTypeKey,
  ]);

  const totals = useMemo(
    () =>
      filtered.reduce(
        (sum, entry) => {
          sum[entry.type] += entry.amount;
          return sum;
        },
        { income: 0, expense: 0 }
      ),
    [filtered]
  );

  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const e of filtered) {
      const label = groupLabelForDate(e.date);
      if (!map.has(label)) map.set(label, []);
      map.get(label)!.push(e);
    }
    return map;
  }, [filtered]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          size={16}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes or categories"
          className="w-full rounded-full border border-border bg-white/5 py-3 pl-10 pr-4 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
        />
      </div>

      <div className="kash-card space-y-3 rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <CalendarDays size={14} className="text-gold" /> Date filter
          </p>
          {(month || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setMonth("");
                setDateFrom("");
                setDateTo("");
              }}
              className="flex items-center gap-1 text-[11px] text-muted"
            >
              <X size={12} /> Clear
            </button>
          )}
        </div>
        <label>
          <span className="mb-1 block text-[10px] uppercase tracking-wide text-muted">
            Specific month
          </span>
          <input
            type="month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              if (event.target.value) {
                setDateFrom("");
                setDateTo("");
              }
            }}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label>
            <span className="mb-1 block text-[10px] uppercase tracking-wide text-muted">
              From
            </span>
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => {
                setDateFrom(event.target.value);
                if (event.target.value) setMonth("");
              }}
              className="min-w-0 w-full rounded-xl border border-border bg-background px-2 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-gold"
            />
          </label>
          <label>
            <span className="mb-1 block text-[10px] uppercase tracking-wide text-muted">
              To
            </span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => {
                setDateTo(event.target.value);
                if (event.target.value) setMonth("");
              }}
              className="min-w-0 w-full rounded-xl border border-border bg-background px-2 py-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-gold"
            />
          </label>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto">
        {(
          [
            { key: "all", label: "All" },
            { key: "income", label: "Income" },
            { key: "expense", label: "Expense" },
          ] as const
        ).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setTypeFilter(f.key)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
              typeFilter === f.key
                ? "bg-gold text-ink"
                : "bg-white/5 text-muted ring-1 ring-border"
            }`}
          >
            {f.label}
          </button>
        ))}
        <div className="mx-1 w-px shrink-0 bg-border" />
        {(
          [
            { key: "all", label: "All tags" },
            { key: "Personal", label: "Personal" },
            { key: "Business", label: "Business" },
          ] as const
        ).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setTagFilter(f.key)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
              tagFilter === f.key
                ? "bg-white text-ink"
                : "bg-white/5 text-muted ring-1 ring-border"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-income/10 p-3">
          <p className="text-[10px] uppercase tracking-wide text-income">Income</p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {formatUGX(totals.income)}
          </p>
        </div>
        <div className="rounded-2xl bg-expense/10 p-3">
          <p className="text-[10px] uppercase tracking-wide text-expense">Expenses</p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {formatUGX(totals.expense)}
          </p>
        </div>
      </div>

      <div className="kash-card rounded-[1.75rem] p-5">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            No entries match your search.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {[...groups.entries()].map(([label, items]) => (
              <div key={label}>
                <p className="pt-3 text-xs font-medium uppercase tracking-wide text-muted">
                  {label}
                </p>
                <div className="divide-y divide-border">
                  {items.map((entry) => (
                    <EntryRow
                      key={entry.id}
                      entry={entry}
                      categoriesByTypeKey={categoriesByTypeKey}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
