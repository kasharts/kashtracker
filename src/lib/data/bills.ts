import { createClient } from "@/lib/supabase/server";
import { throwDataAccessError } from "@/lib/observability";
import type { Bill, BillFrequency, BillPayment } from "@/lib/types";

function mapBill(row: {
  id: string; name: string; amount: number; cat: string; source_cat: string;
  frequency: BillFrequency; due_date: string; anchor_day: number;
  reminder_days: number; note: string; tag: Bill["tag"]; active: boolean;
}): Bill {
  return { id: row.id, name: row.name, amount: row.amount, cat: row.cat,
    sourceCat: row.source_cat, frequency: row.frequency, dueDate: row.due_date,
    anchorDay: row.anchor_day, reminderDays: row.reminder_days, note: row.note,
    tag: row.tag, active: row.active };
}

function mapPayment(row: {
  id: string; bill_id: string; due_date: string; action_date: string;
  status: BillPayment["status"]; amount: number; entry_id: string | null;
}): BillPayment {
  return { id: row.id, billId: row.bill_id, dueDate: row.due_date,
    actionDate: row.action_date, status: row.status, amount: row.amount,
    entryId: row.entry_id };
}

export async function getBills(): Promise<Bill[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("bills")
    .select("id, name, amount, cat, source_cat, frequency, due_date, anchor_day, reminder_days, note, tag, active")
    .order("due_date", { ascending: true });
  if (error) throwDataAccessError("bills.list", error);
  return (data ?? []).map(mapBill);
}

export async function getBillPayments(): Promise<BillPayment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("bill_payments")
    .select("id, bill_id, due_date, action_date, status, amount, entry_id")
    .order("action_date", { ascending: false });
  if (error) throwDataAccessError("bills.payments_list", error);
  return (data ?? []).map(mapPayment);
}

function iso(date: Date) { return date.toISOString().slice(0, 10); }
function utcDate(value: string) { return new Date(`${value}T12:00:00.000Z`); }

export function nextBillDate(current: string, frequency: BillFrequency, anchorDay: number): string | null {
  if (frequency === "once") return null;
  const date = utcDate(current);
  if (frequency === "weekly") {
    date.setUTCDate(date.getUTCDate() + 7);
    return iso(date);
  }
  const year = date.getUTCFullYear() + (frequency === "yearly" ? 1 : date.getUTCMonth() === 11 ? 1 : 0);
  const month = frequency === "yearly" ? date.getUTCMonth() : (date.getUTCMonth() + 1) % 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0, 12)).getUTCDate();
  return iso(new Date(Date.UTC(year, month, Math.min(anchorDay, lastDay), 12)));
}

export interface BillOccurrence {
  billId: string;
  name: string;
  amount: number;
  dueDate: string;
  current: boolean;
  status: "scheduled" | "paid" | "skipped";
}

export function billOccurrences(
  bills: Bill[],
  payments: BillPayment[],
  from: string,
  to: string
): BillOccurrence[] {
  const rows: BillOccurrence[] = payments
    .filter((payment) => payment.dueDate >= from && payment.dueDate <= to)
    .map((payment) => {
      const bill = bills.find((item) => item.id === payment.billId);
      return { billId: payment.billId, name: bill?.name ?? "Bill", amount: payment.amount,
        dueDate: payment.dueDate, current: false, status: payment.status };
    });
  for (const bill of bills.filter((item) => item.active)) {
    let due = bill.dueDate;
    while (due < from) {
      const next = nextBillDate(due, bill.frequency, bill.anchorDay);
      if (!next) { due = ""; break; }
      due = next;
    }
    while (due && due <= to) {
      rows.push({ billId: bill.id, name: bill.name, amount: bill.amount,
        dueDate: due, current: due === bill.dueDate, status: "scheduled" });
      const next = nextBillDate(due, bill.frequency, bill.anchorDay);
      if (!next) break;
      due = next;
    }
  }
  return rows.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name));
}
