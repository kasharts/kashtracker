"use client";

import { useActionState, useState, useTransition } from "react";
import { CalendarCheck, Check, ChevronDown, Clock3, Pause, Play, Plus, SkipForward } from "lucide-react";
import { createBill, payBill, setBillActive, skipBill, updateBill, type BillFormState } from "@/lib/actions/bills";
import { formatShortDate, formatUGX } from "@/lib/format";
import type { Bill, BillFrequency, BillPayment, Category } from "@/lib/types";
import type { BillOccurrence } from "@/lib/data/bills";

const initialState: BillFormState = {};
const frequencyLabels: Record<BillFrequency, string> = { once: "One time", weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" };

function StateMessage({ state }: { state: BillFormState }) {
  if (state.error) return <p className="mt-2 text-xs font-medium text-expense">{state.error}</p>;
  if (state.message) return <p className="mt-2 text-xs font-medium text-income">{state.message}</p>;
  return null;
}

function BillFields({ bill, expenseCategories, incomeCategories, balances }: {
  bill?: Bill; expenseCategories: Category[]; incomeCategories: Category[]; balances: Record<string, number>;
}) {
  return <>
    <input name="name" required defaultValue={bill?.name ?? ""} placeholder="Bill name, e.g. Rent or Internet" className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" />
    <div className="grid grid-cols-2 gap-2">
      <input name="amount" type="number" min={1} required defaultValue={bill?.amount ?? ""} placeholder="Amount" className="min-w-0 rounded-xl border border-border bg-background px-3 py-3 text-sm" />
      <select name="frequency" defaultValue={bill?.frequency ?? "once"} className="min-w-0 rounded-xl border border-border bg-background px-3 py-3 text-sm">{Object.entries(frequencyLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
    </div>
    <div className="grid grid-cols-2 gap-2">
      <label className="text-[10px] text-muted">Next due date<input name="due_date" type="date" required defaultValue={bill?.dueDate ?? ""} className="mt-1 min-w-0 w-full rounded-xl border border-border bg-background px-2 py-2.5 text-xs text-foreground" /></label>
      <label className="text-[10px] text-muted">Remind days before<input name="reminder_days" type="number" min={0} max={30} defaultValue={bill?.reminderDays ?? 3} className="mt-1 min-w-0 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs text-foreground" /></label>
    </div>
    <select name="cat" required defaultValue={bill?.cat ?? expenseCategories[0]?.key} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">{expenseCategories.map((category) => <option key={category.id} value={category.key}>{category.label}</option>)}</select>
    <select name="source_cat" required defaultValue={bill?.sourceCat ?? incomeCategories.find((category) => category.key === "kasharts")?.key ?? incomeCategories[0]?.key} className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">{incomeCategories.map((category) => <option key={category.id} value={category.key}>{category.label} — {formatUGX(balances[category.key] ?? 0)} available</option>)}</select>
    <div className="flex rounded-full bg-background p-1 ring-1 ring-border">{(["Personal", "Business"] as const).map((tag) => <label key={tag} className="flex-1 cursor-pointer"><input className="peer sr-only" type="radio" name="tag" value={tag} defaultChecked={(bill?.tag ?? "Personal") === tag} /><span className="block rounded-full py-2 text-center text-xs text-muted peer-checked:bg-business peer-checked:text-white">{tag}</span></label>)}</div>
    <input name="note" defaultValue={bill?.note ?? ""} placeholder="Note shown on the expense (optional)" className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs" />
  </>;
}

function BillRow({ bill, today, expenseCategories, incomeCategories, balances }: {
  bill: Bill; today: string; expenseCategories: Category[]; incomeCategories: Category[]; balances: Record<string, number>;
}) {
  const [active, setActive] = useState(bill.active);
  const [pendingToggle, startTransition] = useTransition();
  const payWithId = payBill.bind(null, bill.id);
  const skipWithId = skipBill.bind(null, bill.id);
  const updateWithId = updateBill.bind(null, bill.id);
  const [payState, payAction, payPending] = useActionState(payWithId, initialState);
  const [skipState, skipAction, skipPending] = useActionState(skipWithId, initialState);
  const [editState, editAction, editPending] = useActionState(updateWithId, initialState);
  const overdue = active && bill.dueDate < today;
  return (
    <details className="kash-card overflow-hidden rounded-[1.5rem]">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${overdue ? "bg-expense text-white" : "bg-white text-ink"}`}><Clock3 size={17} /></div>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{bill.name}</p><p className={`text-[10px] ${overdue ? "font-semibold text-expense" : "text-muted"}`}>{active ? overdue ? `Overdue · ${formatShortDate(bill.dueDate)}` : `Due ${formatShortDate(bill.dueDate)}` : "Paused"} · {frequencyLabels[bill.frequency]}</p></div>
        <p className="shrink-0 text-sm font-semibold">{formatUGX(bill.amount)}</p><ChevronDown size={14} className="text-muted" />
      </summary>
      <div className="space-y-3 border-t border-border p-4">
        {active && <div className="grid grid-cols-2 gap-2">
          <form action={payAction} className="space-y-2"><input type="hidden" name="action_date" value={today} /><button disabled={payPending} className="flex h-10 w-full items-center justify-center gap-1 rounded-full bg-gold text-xs font-semibold text-ink disabled:opacity-60"><Check size={13} />{payPending ? "Paying…" : "Mark paid"}</button><StateMessage state={payState} /></form>
          <form action={skipAction} onSubmit={(event) => { if (!confirm("Skip this bill occurrence without recording an expense?")) event.preventDefault(); }} className="space-y-2"><input type="hidden" name="action_date" value={today} /><button disabled={skipPending} className="flex h-10 w-full items-center justify-center gap-1 rounded-full border border-border text-xs font-semibold text-muted disabled:opacity-60"><SkipForward size={13} />{skipPending ? "Skipping…" : "Skip once"}</button><StateMessage state={skipState} /></form>
        </div>}
        <button type="button" disabled={pendingToggle} onClick={() => { const next = !active; setActive(next); startTransition(() => setBillActive(bill.id, next)); }} className="flex h-9 w-full items-center justify-center gap-1 rounded-full border border-border text-xs text-muted disabled:opacity-60">{active ? <Pause size={12} /> : <Play size={12} />}{active ? "Pause bill" : "Resume bill"}</button>
        <details><summary className="cursor-pointer text-center text-xs font-medium text-gold">Edit bill details</summary><form action={editAction} className="mt-3 space-y-3"><BillFields bill={bill} expenseCategories={expenseCategories} incomeCategories={incomeCategories} balances={balances} /><StateMessage state={editState} /><button disabled={editPending} className="h-10 w-full rounded-full border border-gold text-xs font-semibold text-gold disabled:opacity-60">{editPending ? "Saving…" : "Save changes"}</button></form></details>
      </div>
    </details>
  );
}

function CalendarGrid({ month, occurrences }: { month: string; occurrences: BillOccurrence[] }) {
  const [year, monthNumber] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const firstWeekday = (new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay() + 6) % 7;
  const cells = Array.from({ length: firstWeekday + days }, (_, index) => index < firstWeekday ? null : index - firstWeekday + 1);
  return <div className="kash-card rounded-[1.5rem] p-3"><div className="grid grid-cols-7 gap-1 text-center text-[9px] uppercase text-muted">{["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div><div className="mt-2 grid grid-cols-7 gap-1">{cells.map((day, index) => {
    if (!day) return <div key={`blank-${index}`} className="min-h-14" />;
    const date = `${month}-${String(day).padStart(2, "0")}`;
    const items = occurrences.filter((item) => item.dueDate === date);
    return <div key={date} className={`min-h-14 rounded-lg border p-1 ${items.length ? "border-gold/35 bg-gold/5" : "border-transparent bg-background"}`}><p className="text-[10px] text-muted">{day}</p><div className="mt-1 space-y-0.5">{items.slice(0, 2).map((item, itemIndex) => <div key={`${item.billId}-${itemIndex}`} title={`${item.name}: ${formatUGX(item.amount)}`} className={`truncate rounded px-1 py-0.5 text-[7px] font-medium ${item.status === "paid" ? "bg-income/20 text-income" : item.status === "skipped" ? "bg-white/10 text-muted" : "bg-expense/15 text-expense"}`}>{item.name}</div>)}{items.length > 2 && <p className="text-[7px] text-muted">+{items.length - 2}</p>}</div></div>;
  })}</div></div>;
}

export function BillsManager({ bills, payments, occurrences, month, today, expenseCategories, incomeCategories, balances }: {
  bills: Bill[]; payments: BillPayment[]; occurrences: BillOccurrence[]; month: string; today: string;
  expenseCategories: Category[]; incomeCategories: Category[]; balances: Record<string, number>;
}) {
  const [createState, createAction, createPending] = useActionState(createBill, initialState);
  const activeBills = bills.filter((bill) => bill.active).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const overdue = activeBills.filter((bill) => bill.dueDate < today);
  const dueSoon = activeBills.filter((bill) => {
    if (bill.dueDate < today) return false;
    const reminderDate = new Date(`${today}T12:00:00.000Z`);
    reminderDate.setUTCDate(reminderDate.getUTCDate() + bill.reminderDays);
    return bill.dueDate <= reminderDate.toISOString().slice(0, 10);
  });
  const monthScheduled = occurrences.filter((item) => item.status === "scheduled").reduce((sum, item) => sum + item.amount, 0);
  const monthPaid = payments.filter((payment) => payment.actionDate.slice(0, 7) === month && payment.status === "paid").reduce((sum, payment) => sum + payment.amount, 0);
  return <div className="space-y-5">
    <section className="grid grid-cols-2 gap-2"><div className="kash-card rounded-2xl p-3"><p className="text-[9px] uppercase text-muted">Overdue</p><p className={`mt-1 text-base font-semibold ${overdue.length ? "text-expense" : "text-foreground"}`}>{overdue.length}</p></div><div className="kash-card rounded-2xl p-3"><p className="text-[9px] uppercase text-muted">Due soon</p><p className={`mt-1 text-base font-semibold ${dueSoon.length ? "text-gold" : "text-foreground"}`}>{dueSoon.length}</p></div><div className="kash-card rounded-2xl p-3"><p className="text-[9px] uppercase text-muted">Scheduled</p><p className="mt-1 truncate text-sm font-semibold">{formatUGX(monthScheduled)}</p></div><div className="kash-card rounded-2xl p-3"><p className="text-[9px] uppercase text-muted">Paid</p><p className="mt-1 truncate text-sm font-semibold text-income">{formatUGX(monthPaid)}</p></div></section>
    <details className="kash-card rounded-[1.5rem] p-4"><summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><Plus size={15} className="text-gold" />Add a bill</summary><form action={createAction} className="mt-4 space-y-3"><BillFields expenseCategories={expenseCategories} incomeCategories={incomeCategories} balances={balances} /><StateMessage state={createState} /><button disabled={createPending} className="h-11 w-full rounded-full bg-gold text-sm font-semibold text-ink disabled:opacity-60">{createPending ? "Saving…" : "Add bill"}</button></form></details>
    <CalendarGrid month={month} occurrences={occurrences} />
    <section><div className="mb-3 flex items-center gap-2"><CalendarCheck size={15} className="text-gold" /><h2 className="text-sm font-semibold">Current bills</h2></div><div className="space-y-3">{bills.length === 0 ? <div className="kash-card rounded-2xl p-6 text-center text-sm text-muted">No bills yet. Add rent, utilities, subscriptions, school fees, or any payment with a due date.</div> : [...activeBills, ...bills.filter((bill) => !bill.active)].map((bill) => <BillRow key={bill.id} bill={bill} today={today} expenseCategories={expenseCategories} incomeCategories={incomeCategories} balances={balances} />)}</div></section>
  </div>;
}
