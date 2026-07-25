"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { Plus, Trash2, Check, Target } from "lucide-react";
import {
  createGoal,
  deleteGoal,
  addContribution,
  type SavingsFormState,
} from "@/lib/actions/savings";
import { formatUGX } from "@/lib/format";
import type { Category, SavingsGoal } from "@/lib/types";

const emptyState: SavingsFormState = {};

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-10 flex-1 items-center justify-center rounded-full bg-gold text-sm font-semibold text-ink transition active:scale-[0.98] disabled:opacity-60"
    >
      {pending ? "Saving…" : children}
    </button>
  );
}

function AddGoalForm({ onDone }: { onDone: () => void }) {
  const [state, action] = useActionState(createGoal, emptyState);

  return (
    <form
      action={action}
      className="space-y-3 rounded-2xl border border-dashed border-border bg-background p-4"
    >
      <input
        type="text"
        name="name"
        required
        placeholder="e.g. Emergency fund"
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        type="number"
        name="target_amount"
        inputMode="numeric"
        min={1}
        required
        placeholder="Target amount (UGX)"
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
      />
      <div>
        <label className="mb-1 block text-xs font-medium text-muted">
          Target date (optional)
        </label>
        <input
          type="date"
          name="target_date"
          className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
        />
      </div>
      {state.error && (
        <p className="text-xs font-medium text-expense">{state.error}</p>
      )}
      <div className="flex gap-2">
        <SubmitButton>Create goal</SubmitButton>
        <button
          type="button"
          onClick={onDone}
          className="flex h-10 items-center justify-center rounded-full bg-surface px-4 text-sm font-medium text-muted ring-1 ring-border"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function ContributionForm({
  goalId,
  incomeCategories,
  expenseCategories,
  availableByIncomeCat,
  onDone,
}: {
  goalId: string;
  incomeCategories: Category[];
  expenseCategories: Category[];
  availableByIncomeCat: Record<string, number>;
  onDone: () => void;
}) {
  const [kind, setKind] = useState<"deposit" | "withdraw">("deposit");
  const options = kind === "deposit" ? incomeCategories : expenseCategories;
  const [linkedCat, setLinkedCat] = useState(options[0]?.key ?? "");
  const addWithGoal = addContribution.bind(null, goalId);
  const [state, action] = useActionState(addWithGoal, emptyState);

  function switchKind(next: "deposit" | "withdraw") {
    setKind(next);
    const nextOptions = next === "deposit" ? incomeCategories : expenseCategories;
    setLinkedCat(nextOptions[0]?.key ?? "");
  }

  const available = kind === "deposit" ? availableByIncomeCat[linkedCat] ?? 0 : null;

  return (
    <form action={action} className="mt-3 space-y-2 rounded-xl border border-border bg-surface p-3">
      <input type="hidden" name="kind" value={kind} />
      <div className="flex rounded-full bg-background p-1 ring-1 ring-border">
        {(["deposit", "withdraw"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => switchKind(k)}
            className={`flex-1 rounded-full py-1.5 text-xs font-medium capitalize transition ${
              kind === k
                ? k === "deposit"
                  ? "bg-income text-white"
                  : "bg-expense text-white"
                : "text-muted"
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-muted">
          {kind === "deposit" ? "From category" : "For category"}
        </label>
        {options.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-background px-3 py-2 text-xs text-muted">
            No {kind === "deposit" ? "income" : "expense"} categories yet.
          </p>
        ) : (
          <select
            name="linked_cat"
            required
            value={linkedCat}
            onChange={(e) => setLinkedCat(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
          >
            {options.map((c) => (
              <option key={c.id} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        )}
        {kind === "deposit" && linkedCat && (
          <p className="mt-1 text-xs text-muted">{formatUGX(available ?? 0)} available</p>
        )}
      </div>

      <input
        type="number"
        name="amount"
        inputMode="numeric"
        min={1}
        required
        placeholder="Amount (UGX)"
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        type="text"
        name="note"
        placeholder="Note (optional)"
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        type="date"
        name="date"
        defaultValue={new Date().toISOString().slice(0, 10)}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
      />
      {state.error && (
        <p className="text-xs font-medium text-expense">{state.error}</p>
      )}
      <div className="flex gap-2">
        <SubmitButton>Log it</SubmitButton>
        <button
          type="button"
          onClick={onDone}
          className="flex h-10 items-center justify-center rounded-full bg-background px-4 text-xs font-medium text-muted ring-1 ring-border"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function GoalCard({
  goal,
  saved,
  incomeCategories,
  expenseCategories,
  availableByIncomeCat,
}: {
  goal: SavingsGoal;
  saved: number;
  incomeCategories: Category[];
  expenseCategories: Category[];
  availableByIncomeCat: Record<string, number>;
}) {
  const [showContribute, setShowContribute] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (removed) return null;

  const pct = goal.targetAmount > 0 ? (saved / goal.targetAmount) * 100 : 0;
  const displayPct = Math.max(0, Math.round(pct));
  const complete = pct >= 100;

  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{goal.name}</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
            <span>
              {formatUGX(saved)} of {formatUGX(goal.targetAmount)}
            </span>
            <span className="font-semibold text-foreground">
              {displayPct}% complete
            </span>
            {goal.targetDate && <span>by {goal.targetDate}</span>}
          </div>
        </div>
        {complete && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-gold/20 px-2 py-1 text-[10px] font-semibold text-gold">
            <Check size={11} strokeWidth={3} />
            Reached
          </span>
        )}
        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            if (!confirm(`Delete "${goal.name}"? This also deletes its contribution history.`)) return;
            startTransition(async () => {
              await deleteGoal(goal.id);
              setRemoved(true);
            });
          }}
          aria-label="Delete goal"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted disabled:opacity-60"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface">
        <div
          className={`h-full rounded-full ${complete ? "bg-gold" : "bg-income"}`}
          style={{ width: `${Math.max(Math.min(pct, 100), saved > 0 ? 3 : 0)}%` }}
        />
      </div>

      {showContribute ? (
        <ContributionForm
          goalId={goal.id}
          incomeCategories={incomeCategories}
          expenseCategories={expenseCategories}
          availableByIncomeCat={availableByIncomeCat}
          onDone={() => setShowContribute(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowContribute(true)}
          className="mt-3 flex items-center gap-1.5 text-xs font-medium text-gold"
        >
          <Plus size={13} />
          Log a deposit or withdrawal
        </button>
      )}
    </div>
  );
}

export function SavingsManager({
  goals,
  totalsByGoal,
  categories,
  availableByIncomeCat,
}: {
  goals: SavingsGoal[];
  totalsByGoal: Record<string, number>;
  categories: Category[];
  availableByIncomeCat: Record<string, number>;
}) {
  const [adding, setAdding] = useState(false);
  const incomeCategories = categories
    .filter((c) => c.type === "income")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const expenseCategories = categories
    .filter((c) => c.type === "expense")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const totalSaved = Object.values(totalsByGoal).reduce((s, v) => s + v, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalPct =
    totalTarget > 0
      ? Math.max(0, Math.round((totalSaved / totalTarget) * 100))
      : 0;

  return (
    <div className="space-y-4">
      {goals.length > 0 && (
        <div className="flex items-center gap-3 rounded-3xl bg-ink p-5 text-white">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold">
            <Target size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-white/50">Total saved</p>
            <p className="text-lg font-semibold">
              {formatUGX(totalSaved)}
              <span className="ml-1.5 text-xs font-normal text-white/50">
                of {formatUGX(totalTarget)}
              </span>
            </p>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gold"
                  style={{ width: `${Math.min(totalPct, 100)}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-gold">{totalPct}%</span>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {goals.map((g) => (
          <GoalCard
            key={g.id}
            goal={g}
            saved={totalsByGoal[g.id] ?? 0}
            incomeCategories={incomeCategories}
            expenseCategories={expenseCategories}
            availableByIncomeCat={availableByIncomeCat}
          />
        ))}
      </div>

      {goals.length === 0 && !adding && (
        <div className="rounded-3xl bg-surface p-6 text-center ring-1 ring-border">
          <p className="text-sm text-muted">
            No savings goals yet. Create one to start tracking progress toward
            something specific.
          </p>
        </div>
      )}

      {adding ? (
        <AddGoalForm onDone={() => setAdding(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-border py-2.5 text-sm font-medium text-muted transition active:scale-[0.98]"
        >
          <Plus size={14} />
          New savings goal
        </button>
      )}
    </div>
  );
}
