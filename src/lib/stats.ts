import type {
  Entry,
  MomoAdvanceTransaction,
  SavingsContribution,
  LoanTransaction,
} from "@/lib/types";

function monthKey(iso: string): string {
  return iso.slice(0, 7); // "YYYY-MM"
}

function localMonthKey(date: Date, delta = 0): string {
  const shifted = new Date(date.getFullYear(), date.getMonth() + delta, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, "0")}`;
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
  /** net savings deposits this month; withdrawals reduce this amount */
  savingsThisMonth: number;
  momoRepaymentsThisMonth: number;
  loanRepaymentsThisMonth: number;
  mom: MonthComparison;
}

export function computeStats(
  entries: Entry[],
  today = new Date(),
  contributions: SavingsContribution[] = [],
  momoTransactions: MomoAdvanceTransaction[] = [],
  loanTransactions: LoanTransaction[] = []
): Stats {
  const thisMonthKey = localMonthKey(today);
  const lastMonthKey = localMonthKey(today, -1);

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
  const savingsThisMonth = contributions
    .filter((contribution) => monthKey(contribution.date) === thisMonthKey)
    .reduce((total, contribution) => total + contribution.amount, 0);
  const savingsLastMonth = contributions
    .filter((contribution) => monthKey(contribution.date) === lastMonthKey)
    .reduce((total, contribution) => total + contribution.amount, 0);
  const momoRepaymentsThisMonth = momoTransactions
    .filter(
      (transaction) =>
        transaction.kind === "repayment" &&
        monthKey(transaction.date) === thisMonthKey
    )
    .reduce((total, transaction) => total + transaction.amount, 0);
  const momoRepaymentsLastMonth = momoTransactions
    .filter(
      (transaction) =>
        transaction.kind === "repayment" &&
        monthKey(transaction.date) === lastMonthKey
    )
    .reduce((total, transaction) => total + transaction.amount, 0);
  const loanRepaymentsThisMonth = loanTransactions
    .filter((transaction) => transaction.kind === "repayment" && monthKey(transaction.date) === thisMonthKey)
    .reduce((total, transaction) => total + transaction.amount, 0);
  const loanRepaymentsLastMonth = loanTransactions
    .filter((transaction) => transaction.kind === "repayment" && monthKey(transaction.date) === lastMonthKey)
    .reduce((total, transaction) => total + transaction.amount, 0);
  const expenseThisMonth = Math.max(
    sum(thisMonthEntries, "expense") +
      savingsThisMonth +
      momoRepaymentsThisMonth +
      loanRepaymentsThisMonth,
    0
  );
  const expenseLastMonth = Math.max(
    sum(lastMonthEntries, "expense") +
      savingsLastMonth +
      momoRepaymentsLastMonth +
      loanRepaymentsLastMonth,
    0
  );

  return {
    incomeByCategoryKey,
    expenseByCategoryKey,
    businessVsPersonal,
    savingsThisMonth: Math.max(savingsThisMonth, 0),
    momoRepaymentsThisMonth,
    loanRepaymentsThisMonth,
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
