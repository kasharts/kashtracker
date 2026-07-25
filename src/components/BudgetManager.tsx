"use client";

import { createElement, useState, useTransition } from "react";
import { X } from "lucide-react";
import { setBudget, deleteBudget } from "@/lib/actions/budgets";
import { getIcon } from "@/lib/icons";
import { formatUGX } from "@/lib/format";
import type { Budget, Category } from "@/lib/types";

function BudgetRow({
  category,
  budget,
  spend,
}: {
  category: Category;
  budget: Budget | undefined;
  spend: number;
}) {
  const [editing, setEditing] = useState(!budget);
  const [amount, setAmount] = useState(String(budget?.amount ?? ""));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const pct = budget && budget.amount > 0 ? (spend / budget.amount) * 100 : 0;
  const over = pct >= 100;
  const near = pct >= 80 && pct < 100;

  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <div className="flex items-center gap-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${category.color}1A`, color: category.color }}
        >
          {createElement(getIcon(category.icon), { size: 16 })}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">
            {category.label}
          </p>
          {budget && !editing && (
            <p className="text-xs text-muted">
              {formatUGX(spend)} of {formatUGX(budget.amount)}
            </p>
          )}
        </div>
        {budget && !editing ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setAmount(String(budget.amount));
                setEditing(true);
              }}
              className="text-xs font-medium text-gold"
            >
              Edit
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                startTransition(async () => {
                  await deleteBudget(budget.id);
                });
              }}
              aria-label="Remove budget"
              className="flex h-7 w-7 items-center justify-center rounded-full text-muted disabled:opacity-60"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}
      </div>

      {budget && !editing && (
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface">
          <div
            className={`h-full rounded-full ${
              over ? "bg-expense" : near ? "bg-gold" : "bg-income"
            }`}
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>
      )}

      {editing && (
        <div className="mt-3 flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Monthly budget (UGX)"
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
          />
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              const value = Number(amount);
              setError(null);
              startTransition(async () => {
                const res = await setBudget(category.key, value);
                if (res.error) setError(res.error);
                else setEditing(false);
              });
            }}
            className="shrink-0 rounded-xl bg-gold px-3 py-2 text-xs font-semibold text-ink disabled:opacity-60"
          >
            Save
          </button>
          {budget && (
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="shrink-0 text-xs font-medium text-muted"
            >
              Cancel
            </button>
          )}
        </div>
      )}
      {error && <p className="mt-1 text-xs font-medium text-expense">{error}</p>}
    </div>
  );
}

export function BudgetManager({
  categories,
  budgetsByCat,
  spendByCat,
}: {
  categories: Category[]; // expense categories, sorted
  budgetsByCat: Record<string, Budget>;
  spendByCat: Record<string, number>;
}) {
  if (categories.length === 0) {
    return (
      <div className="rounded-3xl bg-surface p-6 text-center ring-1 ring-border">
        <p className="text-sm text-muted">
          Add an expense category first, then set a monthly budget for it here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {categories.map((c) => (
        <BudgetRow
          key={c.id}
          category={c}
          budget={budgetsByCat[c.key]}
          spend={spendByCat[c.key] ?? 0}
        />
      ))}
    </div>
  );
}
