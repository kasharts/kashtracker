"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeDollarSign,
  CircleDollarSign,
  Plus,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import {
  addMomoAdvanceFee,
  makeMomoRepayment,
  takeMomoAdvance,
  type MomoAdvanceFormState,
} from "@/lib/actions/momo-advance";
import { formatShortDate, formatUGX } from "@/lib/format";
import type {
  Category,
  MomoAdvanceTransaction,
} from "@/lib/types";

const initialState: MomoAdvanceFormState = {};

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-10 flex-1 items-center justify-center rounded-full bg-gold px-4 text-sm font-semibold text-ink disabled:opacity-60"
    >
      {pending ? "Saving…" : children}
    </button>
  );
}

function FormMessage({ state }: { state: MomoAdvanceFormState }) {
  if (state.error) {
    return <p className="text-xs font-medium text-expense">{state.error}</p>;
  }
  if (state.message) {
    return <p className="text-xs font-medium text-income">{state.message}</p>;
  }
  return null;
}

function AdvanceForm({ onDone }: { onDone: () => void }) {
  const [state, action] = useActionState(takeMomoAdvance, initialState);
  return (
    <form action={action} className="space-y-3 rounded-2xl bg-background p-4">
      <p className="text-sm font-semibold text-foreground">Take an advance</p>
      <input
        name="amount"
        type="number"
        min={1}
        inputMode="numeric"
        required
        placeholder="Amount received (UGX)"
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        name="date"
        type="date"
        defaultValue={new Date().toISOString().slice(0, 10)}
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        name="note"
        placeholder="Note (optional)"
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      />
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton>Add advance</SubmitButton>
        <button
          type="button"
          onClick={onDone}
          className="rounded-full px-4 text-sm text-muted ring-1 ring-border"
        >
          Close
        </button>
      </div>
    </form>
  );
}

function FeeForm({ onDone }: { onDone: () => void }) {
  const [state, action] = useActionState(addMomoAdvanceFee, initialState);
  return (
    <form action={action} className="space-y-3 rounded-2xl bg-background p-4">
      <p className="text-sm font-semibold text-foreground">Add an MTN fee</p>
      <input
        name="amount"
        type="number"
        min={1}
        inputMode="numeric"
        required
        placeholder="Fee amount (UGX)"
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        name="date"
        type="date"
        defaultValue={new Date().toISOString().slice(0, 10)}
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        name="note"
        placeholder="Fee description (optional)"
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      />
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton>Add fee</SubmitButton>
        <button
          type="button"
          onClick={onDone}
          className="rounded-full px-4 text-sm text-muted ring-1 ring-border"
        >
          Close
        </button>
      </div>
    </form>
  );
}

function RepaymentForm({
  incomeCategories,
  walletByCat,
  outstanding,
  onDone,
}: {
  incomeCategories: Category[];
  walletByCat: Record<string, number>;
  outstanding: number;
  onDone: () => void;
}) {
  const [state, action] = useActionState(makeMomoRepayment, initialState);
  const [linkedCat, setLinkedCat] = useState(
    incomeCategories[0]?.key ?? ""
  );

  return (
    <form action={action} className="space-y-3 rounded-2xl bg-background p-4">
      <p className="text-sm font-semibold text-foreground">Manual repayment</p>
      <p className="text-xs text-muted">
        You currently owe {formatUGX(outstanding)}.
      </p>
      <select
        name="linked_cat"
        required
        value={linkedCat}
        onChange={(event) => setLinkedCat(event.target.value)}
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      >
        {incomeCategories.map((category) => (
          <option key={category.id} value={category.key}>
            {category.label} — {formatUGX(walletByCat[category.key] ?? 0)}
          </option>
        ))}
      </select>
      <input
        name="amount"
        type="number"
        min={1}
        max={outstanding}
        inputMode="numeric"
        required
        placeholder="Repayment amount (UGX)"
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        name="date"
        type="date"
        defaultValue={new Date().toISOString().slice(0, 10)}
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      />
      <input
        name="note"
        placeholder="Note (optional)"
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold"
      />
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton>Record repayment</SubmitButton>
        <button
          type="button"
          onClick={onDone}
          className="rounded-full px-4 text-sm text-muted ring-1 ring-border"
        >
          Close
        </button>
      </div>
    </form>
  );
}

export function MomoAdvanceManager({
  transactions,
  summary,
  incomeCategories,
  walletByCat,
}: {
  transactions: MomoAdvanceTransaction[];
  summary: {
    borrowed: number;
    repaid: number;
    fees: number;
    outstanding: number;
    repaymentPct: number;
  };
  incomeCategories: Category[];
  walletByCat: Record<string, number>;
}) {
  const [openForm, setOpenForm] = useState<
    "advance" | "repayment" | "fee" | null
  >(null);
  const [historyMonth, setHistoryMonth] = useState("");
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");
  const filteredTransactions = useMemo(
    () =>
      transactions.filter((transaction) => {
        if (historyMonth && transaction.date.slice(0, 7) !== historyMonth) {
          return false;
        }
        if (!historyMonth && historyFrom && transaction.date < historyFrom) {
          return false;
        }
        if (!historyMonth && historyTo && transaction.date > historyTo) {
          return false;
        }
        return true;
      }),
    [transactions, historyMonth, historyFrom, historyTo]
  );

  return (
    <div className="space-y-5">
      <section className="kash-card rounded-[1.75rem] p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-white/50">Outstanding MoMo Advance</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatUGX(summary.outstanding)}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-gold">
            <BadgeDollarSign size={21} />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gold"
              style={{ width: `${summary.repaymentPct}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-gold">
            {summary.repaymentPct}% repaid
          </span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-white/5 p-2">
            <p className="text-[10px] text-white/50">Borrowed</p>
            <p className="mt-0.5 truncate text-xs font-semibold">
              {formatUGX(summary.borrowed)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 p-2">
            <p className="text-[10px] text-white/50">Repaid</p>
            <p className="mt-0.5 truncate text-xs font-semibold">
              {formatUGX(summary.repaid)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 p-2">
            <p className="text-[10px] text-white/50">Fees</p>
            <p className="mt-0.5 truncate text-xs font-semibold">
              {formatUGX(summary.fees)}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gold/30 bg-gold/10 p-4">
        <div className="flex gap-3">
          <ShieldCheck className="mt-0.5 shrink-0 text-gold" size={18} />
          <div>
            <p className="text-sm font-semibold text-foreground">
              Kash Arts pays this first
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              New Kash Arts income automatically repays the amount owed. Only
              the remainder stays available in the Kash Arts wallet.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setOpenForm(openForm === "advance" ? null : "advance")}
          className="flex flex-col items-center gap-1.5 rounded-2xl bg-gold p-3 text-xs font-semibold text-ink"
        >
          <Plus size={17} />
          Advance
        </button>
        <button
          type="button"
          disabled={summary.outstanding === 0}
          onClick={() =>
            setOpenForm(openForm === "repayment" ? null : "repayment")
          }
          className="kash-card flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs font-medium disabled:opacity-40"
        >
          <CircleDollarSign size={17} />
          Repay
        </button>
        <button
          type="button"
          onClick={() => setOpenForm(openForm === "fee" ? null : "fee")}
          className="kash-card flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs font-medium"
        >
          <Receipt size={17} />
          Add fee
        </button>
      </div>

      {openForm === "advance" && (
        <AdvanceForm onDone={() => setOpenForm(null)} />
      )}
      {openForm === "fee" && <FeeForm onDone={() => setOpenForm(null)} />}
      {openForm === "repayment" && (
        <RepaymentForm
          incomeCategories={incomeCategories}
          walletByCat={walletByCat}
          outstanding={summary.outstanding}
          onDone={() => setOpenForm(null)}
        />
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">History</h2>
        <div className="kash-card mb-3 space-y-2 rounded-2xl p-3">
          <input
            type="month"
            value={historyMonth}
            aria-label="MoMo history month"
            onChange={(event) => {
              setHistoryMonth(event.target.value);
              if (event.target.value) {
                setHistoryFrom("");
                setHistoryTo("");
              }
            }}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={historyFrom}
              max={historyTo || undefined}
              aria-label="MoMo history from date"
              onChange={(event) => {
                setHistoryFrom(event.target.value);
                if (event.target.value) setHistoryMonth("");
              }}
              className="min-w-0 rounded-xl border border-border bg-background px-2 py-2 text-xs outline-none focus:ring-2 focus:ring-gold"
            />
            <input
              type="date"
              value={historyTo}
              min={historyFrom || undefined}
              aria-label="MoMo history to date"
              onChange={(event) => {
                setHistoryTo(event.target.value);
                if (event.target.value) setHistoryMonth("");
              }}
              className="min-w-0 rounded-xl border border-border bg-background px-2 py-2 text-xs outline-none focus:ring-2 focus:ring-gold"
            />
          </div>
          {(historyMonth || historyFrom || historyTo) && (
            <button
              type="button"
              onClick={() => {
                setHistoryMonth("");
                setHistoryFrom("");
                setHistoryTo("");
              }}
              className="text-xs font-medium text-gold"
            >
              Clear date filter
            </button>
          )}
        </div>
        {filteredTransactions.length === 0 ? (
          <div className="kash-card rounded-[1.75rem] p-6 text-center text-sm text-muted">
            No MoMo Advance activity matches this period.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTransactions.map((transaction) => {
              const isAdvance = transaction.kind === "advance";
              const isRepayment = transaction.kind === "repayment";
              const Icon = isAdvance
                ? ArrowDownLeft
                : isRepayment
                  ? ArrowUpRight
                  : Receipt;
              return (
                <div
                  key={transaction.id}
                  className="kash-card flex items-center gap-3 rounded-2xl p-4"
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${
                      isAdvance
                        ? "bg-income/10 text-income"
                        : "bg-expense/10 text-expense"
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium capitalize text-foreground">
                      {transaction.kind}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {transaction.note || formatShortDate(transaction.date)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-sm font-semibold ${
                        isAdvance ? "text-income" : "text-expense"
                      }`}
                    >
                      {isAdvance ? "+" : "−"}
                      {formatUGX(transaction.amount)}
                    </p>
                    <p className="text-[10px] text-muted">
                      {formatShortDate(transaction.date)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
