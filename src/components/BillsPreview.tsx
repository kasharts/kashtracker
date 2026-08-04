import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarCheck } from "lucide-react";
import { formatShortDate, formatUGX } from "@/lib/format";
import type { Bill } from "@/lib/types";

export function BillsPreview({ bills, today }: { bills: Bill[]; today: string }) {
  const active = bills.filter((bill) => bill.active).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const overdue = active.filter((bill) => bill.dueDate < today);
  const next = active[0];
  const reminderDate = next ? new Date(`${today}T12:00:00.000Z`) : null;
  if (next && reminderDate) reminderDate.setUTCDate(reminderDate.getUTCDate() + next.reminderDays);
  const dueSoon = Boolean(next && reminderDate && next.dueDate <= reminderDate.toISOString().slice(0, 10));
  return <Link href="/bills" className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"><div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${overdue.length ? "bg-expense text-white" : dueSoon ? "bg-gold text-ink" : "bg-white text-ink"}`}>{overdue.length ? <AlertTriangle size={16} /> : <CalendarCheck size={16} />}</div><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{overdue.length ? `${overdue.length} overdue ${overdue.length === 1 ? "bill" : "bills"}` : next ? `${dueSoon ? "Due soon" : "Next bill"} · ${formatUGX(next.amount)}` : "Bills calendar"}</p><p className="truncate text-xs text-muted">{overdue.length ? "Review overdue payments" : next ? `${next.name} due ${formatShortDate(next.dueDate)}` : "Add bills and never miss a due date"}</p></div><ArrowRight size={15} className="shrink-0 text-muted" /></Link>;
}
