"use client";

import { useActionState, useState } from "react";
import { Building2, ChevronDown, Plus, Smartphone, UserRound } from "lucide-react";
import { addLoanTransaction, createLoan, updateLoanDetails, type LoanFormState } from "@/lib/actions/loans";
import { formatShortDate, formatUGX } from "@/lib/format";
import type { Category, LenderType, Loan, LoanSummary, LoanTransaction, LoanTransactionKind } from "@/lib/types";

const initialState: LoanFormState = {};
const today = () => new Date().toISOString().slice(0, 10);
const lenderLabels: Record<LenderType, string> = {
  person: "Person",
  business: "Business",
  organization: "Organisation",
  app: "Loan app",
  bank: "Bank",
  other: "Other",
};

function StateMessage({ state }: { state: LoanFormState }) {
  if (state.error) return <p className="text-xs font-medium text-expense">{state.error}</p>;
  if (state.message) return <p className="text-xs font-medium text-income">{state.message}</p>;
  return null;
}

function LenderIcon({ type }: { type: LenderType }) {
  if (type === "person") return <UserRound size={17} />;
  if (type === "app") return <Smartphone size={17} />;
  return <Building2 size={17} />;
}

function WalletOptions({ categories, balances }: { categories: Category[]; balances: Record<string, number> }) {
  return categories.map((category) => (
    <option key={category.id} value={category.key}>
      {category.label} — {formatUGX(balances[category.key] ?? 0)} available
    </option>
  ));
}

function TransactionForm({
  loanId,
  kind,
  categories,
  balances,
}: {
  loanId: string;
  kind: LoanTransactionKind;
  categories: Category[];
  balances: Record<string, number>;
}) {
  const actionWithLoan = addLoanTransaction.bind(null, loanId, kind);
  const [state, action, pending] = useActionState(actionWithLoan, initialState);
  const needsWallet = kind === "repayment" || kind === "disbursement";
  const label = kind === "disbursement" ? "Additional borrowing" : kind === "repayment" ? "Repayment" : kind === "interest" ? "Interest" : "Fee";
  return (
    <form action={action} className="space-y-2 rounded-2xl border border-border bg-background p-3">
      <p className="text-xs font-semibold text-foreground">Add {label.toLowerCase()}</p>
      <div className="grid grid-cols-2 gap-2">
        <input name="amount" type="number" min={1} required placeholder="Amount" className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm" />
        <input name="date" type="date" required defaultValue={today()} className="min-w-0 rounded-xl border border-border bg-surface px-2 py-2.5 text-xs" />
      </div>
      {needsWallet && (
        <select name="linked_cat" required className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-xs">
          <WalletOptions categories={categories} balances={balances} />
        </select>
      )}
      <input name="note" placeholder="Note (optional)" className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-xs" />
      <StateMessage state={state} />
      <button disabled={pending} className="h-9 w-full rounded-full bg-gold text-xs font-semibold text-ink disabled:opacity-60">
        {pending ? "Saving…" : `Record ${label.toLowerCase()}`}
      </button>
    </form>
  );
}

function LoanCard({
  loan,
  summary,
  transactions,
  categories,
  balances,
}: {
  loan: Loan;
  summary: LoanSummary;
  transactions: LoanTransaction[];
  categories: Category[];
  balances: Record<string, number>;
}) {
  const editWithId = updateLoanDetails.bind(null, loan.id);
  const [editState, editAction, editPending] = useActionState(editWithId, initialState);
  const overdue = Boolean(loan.dueDate && loan.dueDate < today() && summary.outstanding > 0);
  const status = summary.outstanding === 0 ? "Paid" : overdue ? "Overdue" : "Active";
  const statusClass = summary.outstanding === 0 ? "text-income" : overdue ? "text-expense" : "text-gold";
  return (
    <details className="kash-card overflow-hidden rounded-[1.5rem]">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-ink">
          <LenderIcon type={loan.lenderType} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{loan.lenderName}</p>
          <p className="text-[11px] text-muted">{lenderLabels[loan.lenderType]}{loan.dueDate ? ` · due ${formatShortDate(loan.dueDate)}` : ""}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-foreground">{formatUGX(summary.outstanding)}</p>
          <p className={`text-[10px] font-semibold ${statusClass}`}>{status}</p>
        </div>
        <ChevronDown size={15} className="text-muted" />
      </summary>
      <div className="space-y-4 border-t border-border p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-background p-2"><p className="text-[10px] text-muted">Borrowed</p><p className="text-xs font-semibold">{formatUGX(summary.borrowed)}</p></div>
          <div className="rounded-xl bg-background p-2"><p className="text-[10px] text-muted">Charges</p><p className="text-xs font-semibold">{formatUGX(summary.charges)}</p></div>
          <div className="rounded-xl bg-background p-2"><p className="text-[10px] text-muted">Repaid</p><p className="text-xs font-semibold">{formatUGX(summary.repaid)}</p></div>
        </div>

        {summary.outstanding > 0 && (
          <div className="grid gap-3">
            <TransactionForm loanId={loan.id} kind="repayment" categories={categories} balances={balances} />
            <details>
              <summary className="cursor-pointer text-center text-xs font-medium text-gold">More loan actions</summary>
              <div className="mt-3 grid gap-3">
                <TransactionForm loanId={loan.id} kind="disbursement" categories={categories} balances={balances} />
                <TransactionForm loanId={loan.id} kind="interest" categories={categories} balances={balances} />
                <TransactionForm loanId={loan.id} kind="fee" categories={categories} balances={balances} />
              </div>
            </details>
          </div>
        )}

        <details>
          <summary className="cursor-pointer text-xs font-medium text-muted">Edit loan details</summary>
          <form action={editAction} className="mt-3 space-y-2">
            <input name="lender_name" required defaultValue={loan.lenderName} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm" />
            <select name="lender_type" defaultValue={loan.lenderType} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm">
              {Object.entries(lenderLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input name="reference" defaultValue={loan.reference} placeholder="Reference" className="rounded-xl border border-border bg-background px-3 py-2.5 text-xs" />
              <input name="due_date" type="date" defaultValue={loan.dueDate ?? ""} className="min-w-0 rounded-xl border border-border bg-background px-2 py-2.5 text-xs" />
            </div>
            <input name="purpose" defaultValue={loan.purpose} placeholder="Purpose" className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs" />
            <StateMessage state={editState} />
            <button disabled={editPending} className="h-9 w-full rounded-full border border-gold text-xs font-semibold text-gold disabled:opacity-60">{editPending ? "Saving…" : "Save loan details"}</button>
          </form>
        </details>

        <div>
          <p className="mb-2 text-xs font-semibold text-foreground">Transaction history</p>
          <div className="space-y-1.5">
            {transactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between rounded-xl bg-background px-3 py-2 text-xs">
                <div><p className="capitalize text-foreground">{transaction.kind}</p><p className="text-[10px] text-muted">{formatShortDate(transaction.date)}{transaction.note ? ` · ${transaction.note}` : ""}</p></div>
                <p className={transaction.kind === "repayment" ? "font-semibold text-income" : "font-semibold text-foreground"}>{transaction.kind === "repayment" ? "−" : "+"}{formatUGX(transaction.amount)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </details>
  );
}

export function LoanManager({
  loans,
  transactions,
  summaries,
  categories,
  balances,
}: {
  loans: Loan[];
  transactions: LoanTransaction[];
  summaries: Record<string, LoanSummary>;
  categories: Category[];
  balances: Record<string, number>;
}) {
  const [createState, createAction, createPending] = useActionState(createLoan, initialState);
  const [statusFilter, setStatusFilter] = useState("active");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const total = loanSummaryForAll(summaries);
  const filtered = loans.filter((loan) => {
    const summary = summaries[loan.id] ?? emptySummary;
    if (statusFilter === "active" && summary.outstanding <= 0) return false;
    if (statusFilter === "paid" && summary.outstanding > 0) return false;
    const loanRows = transactions.filter((row) => row.loanId === loan.id);
    return loanRows.some((row) => (!from || row.date >= from) && (!to || row.date <= to));
  });

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3">
        <div className="kash-card rounded-2xl p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Total owed</p><p className="mt-1 text-lg font-semibold text-expense">{formatUGX(total.outstanding)}</p></div>
        <div className="kash-card rounded-2xl p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Total repaid</p><p className="mt-1 text-lg font-semibold text-income">{formatUGX(total.repaid)}</p></div>
      </section>

      <details className="kash-card rounded-[1.5rem] p-4">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><Plus size={16} className="text-gold" />Record a new loan</summary>
        <form action={createAction} className="mt-4 space-y-3">
          <input name="lender_name" required placeholder="Lender name, e.g. Fido or Sarah" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" />
          <select name="lender_type" defaultValue="app" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">
            {Object.entries(lenderLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input name="amount" type="number" min={1} required placeholder="Amount received" className="min-w-0 rounded-xl border border-border bg-background px-3 py-3 text-sm" />
            <input name="fee" type="number" min={0} defaultValue={0} placeholder="Initial fee" className="min-w-0 rounded-xl border border-border bg-background px-3 py-3 text-sm" />
          </div>
          <select name="linked_cat" required className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"><WalletOptions categories={categories} balances={balances} /></select>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px] text-muted">Received date<input name="date" type="date" required defaultValue={today()} className="mt-1 min-w-0 w-full rounded-xl border border-border bg-background px-2 py-2.5 text-xs text-foreground" /></label>
            <label className="text-[10px] text-muted">Due date<input name="due_date" type="date" className="mt-1 min-w-0 w-full rounded-xl border border-border bg-background px-2 py-2.5 text-xs text-foreground" /></label>
          </div>
          <input name="reference" placeholder="Loan/account reference (optional)" className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs" />
          <input name="purpose" placeholder="Purpose (optional)" className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs" />
          <input name="note" placeholder="Note (optional)" className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs" />
          <StateMessage state={createState} />
          <button disabled={createPending} className="h-11 w-full rounded-full bg-gold text-sm font-semibold text-ink disabled:opacity-60">{createPending ? "Saving…" : "Save loan"}</button>
        </form>
      </details>

      <section className="space-y-3">
        <div className="flex rounded-full bg-white/5 p-1 ring-1 ring-border">
          {["active", "paid", "all"].map((filter) => <button key={filter} onClick={() => setStatusFilter(filter)} className={`flex-1 rounded-full py-2 text-xs capitalize ${statusFilter === filter ? "bg-white text-ink" : "text-muted"}`}>{filter}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[10px] text-muted">Activity from<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 min-w-0 w-full rounded-xl border border-border bg-background px-2 py-2 text-xs text-foreground" /></label>
          <label className="text-[10px] text-muted">Activity to<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 min-w-0 w-full rounded-xl border border-border bg-background px-2 py-2 text-xs text-foreground" /></label>
        </div>
        {filtered.length === 0 ? <div className="kash-card rounded-2xl p-6 text-center text-sm text-muted">No loans match these filters.</div> : filtered.map((loan) => <LoanCard key={loan.id} loan={loan} summary={summaries[loan.id] ?? emptySummary} transactions={transactions.filter((row) => row.loanId === loan.id && (!from || row.date >= from) && (!to || row.date <= to))} categories={categories} balances={balances} />)}
      </section>
    </div>
  );
}

const emptySummary: LoanSummary = { borrowed: 0, charges: 0, repaid: 0, outstanding: 0, cashImpact: 0 };
function loanSummaryForAll(summaries: Record<string, LoanSummary>): LoanSummary {
  return Object.values(summaries).reduce((total, summary) => ({
    borrowed: total.borrowed + summary.borrowed,
    charges: total.charges + summary.charges,
    repaid: total.repaid + summary.repaid,
    outstanding: total.outstanding + summary.outstanding,
    cashImpact: total.cashImpact + summary.cashImpact,
  }), { ...emptySummary });
}
