"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toggleRecurringRule, deleteRecurringRule } from "@/lib/actions/recurring";
import { categoryMeta } from "@/lib/categories";
import { formatUGX } from "@/lib/format";
import type { Category, RecurringRule } from "@/lib/types";

function RuleRow({
  rule,
  categoriesByTypeKey,
}: {
  rule: RecurringRule;
  categoriesByTypeKey: Record<string, Category>;
}) {
  const meta = categoryMeta(rule, categoriesByTypeKey);
  const Icon = meta.icon;
  const [active, setActive] = useState(rule.active);
  const [removed, setRemoved] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (removed) return null;

  return (
    <div className="flex items-center gap-3 py-3">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${meta.color}1A`, color: meta.color }}
      >
        <Icon size={18} strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {rule.note || meta.label}
        </p>
        <p className="text-xs text-muted">
          {meta.label} · {rule.frequency} · next {rule.nextRunDate}
        </p>
      </div>

      <p
        className={`shrink-0 text-sm font-semibold ${
          rule.type === "income" ? "text-income" : "text-expense"
        }`}
      >
        {rule.type === "income" ? "+" : "-"}
        {formatUGX(rule.amount)}
      </p>

      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          const next = !active;
          setActive(next);
          startTransition(async () => {
            await toggleRecurringRule(rule.id, next);
          });
        }}
        aria-label={active ? "Pause" : "Resume"}
        className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-60 ${
          active ? "bg-gold" : "bg-border"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
            active ? "left-5" : "left-0.5"
          }`}
        />
      </button>

      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          if (!confirm("Stop this recurring entry? It won't create new entries anymore.")) return;
          startTransition(async () => {
            await deleteRecurringRule(rule.id);
            setRemoved(true);
          });
        }}
        aria-label="Delete"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-expense disabled:opacity-60"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

export function RecurringManager({
  rules,
  categoriesByTypeKey,
}: {
  rules: RecurringRule[];
  categoriesByTypeKey: Record<string, Category>;
}) {
  if (rules.length === 0) {
    return (
      <div className="rounded-3xl bg-surface p-6 text-center ring-1 ring-border">
        <p className="text-sm text-muted">
          No recurring entries yet. Check &quot;Repeat this entry&quot; when
          adding an income or expense to set one up.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-border">
      <div className="divide-y divide-border">
        {rules.map((rule) => (
          <RuleRow key={rule.id} rule={rule} categoriesByTypeKey={categoriesByTypeKey} />
        ))}
      </div>
    </div>
  );
}
