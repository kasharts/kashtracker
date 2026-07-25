import type { Entry } from "@/lib/types";

function monthKey(iso: string): string {
  return iso.slice(0, 7); // "YYYY-MM"
}

function shiftMonth(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null; // null = "new"
  return ((current - previous) / previous) * 100;
}

export interface MonthComparison {
  incomeThisMonth: number;
  incomeLastMonth: number;
  incomeChangePct: number | null;
  expenseThisMonth: number;
  expenseLastMonth: number;
  expenseChangePct: number | null;
}

export interface Stats {
  /** income entries this month, summed by category key */
  incomeByCategoryKey: Record<string, number>;
  /** expense entries this month, summed by category key */
  expenseByCategoryKey: Record<string, number>;
  businessVsPersonal: { business: number; personal: number };
  mom: MonthComparison;
}

export function computeStats(entries: Entry[], today = new Date()): Stats {
  const thisMonthKey = monthKey(today.toISOString());
  const lastMonthKey = monthKey(shiftMonth(today, -1).toISOString());

  const thisMonthEntries = entries.filter(
    (e) => monthKey(e.date) === thisMonthKey
  );
  const lastMonthEntries = entries.filter(
    (e) => monthKey(e.date) === lastMonthKey
  );

  const incomeByCategoryKey: Record<string, number> = {};
  const expenseByCategoryKey: Record<string, number> = {};
  const businessVsPersonal = { business: 0, personal: 0 };

  for (const e of thisMonthEntries) {
    if (e.type === "income") {
      incomeByCategoryKey[e.cat] = (incomeByCategoryKey[e.cat] ?? 0) + e.amount;
    } else {
      expenseByCategoryKey[e.cat] = (expenseByCategoryKey[e.cat] ?? 0) + e.amount;
      if (e.tag === "Business") businessVsPersonal.business += e.amount;
      else businessVsPersonal.personal += e.amount;
    }
  }

  const sum = (list: Entry[], type: Entry["type"]) =>
    list.filter((e) => e.type === type).reduce((s, e) => s + e.amount, 0);

  const incomeThisMonth = sum(thisMonthEntries, "income");
  const incomeLastMonth = sum(lastMonthEntries, "income");
  const expenseThisMonth = sum(thisMonthEntries, "expense");
  const expenseLastMonth = sum(lastMonthEntries, "expense");

  return {
    incomeByCategoryKey,
    expenseByCategoryKey,
    businessVsPersonal,
    mom: {
      incomeThisMonth,
      incomeLastMonth,
      incomeChangePct: pctChange(incomeThisMonth, incomeLastMonth),
      expenseThisMonth,
      expenseLastMonth,
      expenseChangePct: pctChange(expenseThisMonth, expenseLastMonth),
    },
  };
}
