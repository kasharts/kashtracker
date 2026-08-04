import { nextOccurrence } from "@/lib/recurring";
import { loanSummariesById, loanSummary } from "@/lib/data/loans";
import { momoAdvanceSummary } from "@/lib/data/momo-advance";
import { nextBillDate } from "@/lib/data/bills";
import type { Bill, Entry, Loan, LoanTransaction, MomoAdvanceTransaction, RecurringRule, SavingsContribution } from "@/lib/types";

export type ForecastScenario = "conservative" | "expected" | "optimistic";
export type ForecastEventKind = "recurring-income" | "recurring-expense" | "bill-due" | "loan-due" | "estimated-income" | "estimated-expense";

export interface ForecastEvent {
  date: string;
  kind: ForecastEventKind;
  label: string;
  amount: number;
}

export interface ForecastPoint {
  date: string;
  balance: number;
  inflow: number;
  outflow: number;
}

export interface CashFlowForecast {
  scenario: ForecastScenario;
  horizonDays: number;
  currentCash: number;
  endingCash: number;
  lowestCash: number;
  lowestDate: string;
  shortfallDate: string | null;
  scheduledIncome: number;
  scheduledExpenses: number;
  estimatedIncome: number;
  estimatedExpenses: number;
  loansDue: number;
  historyDays: number;
  confidence: "low" | "medium" | "high";
  points: ForecastPoint[];
  events: ForecastEvent[];
}

const scenarioFactors: Record<ForecastScenario, { income: number; expense: number }> = {
  conservative: { income: 0.8, expense: 1.15 },
  expected: { income: 1, expense: 1 },
  optimistic: { income: 1.1, expense: 0.9 },
};

export function calculatePortfolioCash(
  entries: Entry[],
  savings: SavingsContribution[],
  momoTransactions: MomoAdvanceTransaction[],
  loanTransactions: LoanTransaction[]
): number {
  const income = entries.filter((entry) => entry.type === "income").reduce((sum, entry) => sum + entry.amount, 0);
  const expenses = entries.filter((entry) => entry.type === "expense").reduce((sum, entry) => sum + entry.amount, 0);
  const savingsHeld = savings.reduce((sum, contribution) => sum + contribution.amount, 0);
  return income - expenses - savingsHeld + momoAdvanceSummary(momoTransactions).cashImpact + loanSummary(loanTransactions).cashImpact;
}

function parseDate(iso: string): Date {
  return new Date(`${iso}T12:00:00.000Z`);
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const date = parseDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate(date);
}

function daysBetween(from: string, to: string): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86_400_000);
}

function roundMoney(value: number): number {
  return Math.round(value);
}

export function todayInKampala(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Africa/Kampala",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function buildCashFlowForecast({
  currentCash,
  entries,
  recurringRules,
  loans,
  loanTransactions,
  bills = [],
  today,
  horizonDays = 30,
  scenario = "expected",
}: {
  currentCash: number;
  entries: Entry[];
  recurringRules: RecurringRule[];
  loans: Loan[];
  loanTransactions: LoanTransaction[];
  bills?: Bill[];
  today: string;
  horizonDays?: number;
  scenario?: ForecastScenario;
}): CashFlowForecast {
  const endDate = addDays(today, horizonDays);
  const historyStart = addDays(today, -90);
  const historical = entries.filter((entry) => entry.date < today && entry.date >= historyStart);
  const oldestDate = historical.reduce<string | null>((oldest, entry) => !oldest || entry.date < oldest ? entry.date : oldest, null);
  const historyDays = oldestDate ? Math.min(90, Math.max(1, daysBetween(oldestDate, today))) : 0;
  const denominator = Math.max(historyDays, 30);
  const nonRecurring = historical.filter((entry) => !entry.recurringRuleId);
  const averageDailyIncome = nonRecurring.filter((entry) => entry.type === "income").reduce((sum, entry) => sum + entry.amount, 0) / denominator;
  const averageDailyExpense = nonRecurring.filter((entry) => entry.type === "expense").reduce((sum, entry) => sum + entry.amount, 0) / denominator;
  const factors = scenarioFactors[scenario];
  const dailyEstimatedIncome = roundMoney(averageDailyIncome * factors.income);
  const dailyEstimatedExpense = roundMoney(averageDailyExpense * factors.expense);
  const events: ForecastEvent[] = [];

  for (const rule of recurringRules.filter((item) => item.active)) {
    let date = rule.nextRunDate < today ? today : rule.nextRunDate;
    while (date <= endDate) {
      events.push({
        date,
        kind: rule.type === "income" ? "recurring-income" : "recurring-expense",
        label: rule.note.trim() || `${rule.frequency} ${rule.type}`,
        amount: rule.amount,
      });
      date = nextOccurrence(date, rule.frequency);
    }
  }

  for (const bill of bills.filter((item) => item.active)) {
    let due: string | null = bill.dueDate;
    while (due && due <= endDate) {
      events.push({
        date: due < today ? today : due,
        kind: "bill-due",
        label: `${bill.name} due`,
        amount: bill.amount,
      });
      due = nextBillDate(due, bill.frequency, bill.anchorDay);
    }
  }

  const summaries = loanSummariesById(loanTransactions);
  for (const loan of loans) {
    const outstanding = summaries[loan.id]?.outstanding ?? 0;
    if (!loan.dueDate || outstanding <= 0 || loan.dueDate > endDate) continue;
    events.push({
      date: loan.dueDate < today ? today : loan.dueDate,
      kind: "loan-due",
      label: `${loan.lenderName} loan due`,
      amount: outstanding,
    });
  }

  const points: ForecastPoint[] = [];
  let balance = currentCash;
  let scheduledIncome = 0;
  let scheduledExpenses = 0;
  let estimatedIncome = 0;
  let estimatedExpenses = 0;
  let loansDue = 0;
  let lowestCash = currentCash;
  let lowestDate = today;
  let shortfallDate: string | null = currentCash < 0 ? today : null;

  for (let day = 0; day <= horizonDays; day += 1) {
    const date = addDays(today, day);
    let inflow = 0;
    let outflow = 0;
    if (day > 0) {
      inflow += dailyEstimatedIncome;
      outflow += dailyEstimatedExpense;
      estimatedIncome += dailyEstimatedIncome;
      estimatedExpenses += dailyEstimatedExpense;
    }
    for (const event of events.filter((item) => item.date === date)) {
      if (event.kind === "recurring-income") {
        inflow += event.amount;
        scheduledIncome += event.amount;
      } else {
        outflow += event.amount;
        if (event.kind === "loan-due") loansDue += event.amount;
        else scheduledExpenses += event.amount;
      }
    }
    balance += inflow - outflow;
    if (balance < lowestCash) {
      lowestCash = balance;
      lowestDate = date;
    }
    if (!shortfallDate && balance < 0) shortfallDate = date;
    points.push({ date, balance, inflow, outflow });
  }

  events.sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind));
  return {
    scenario,
    horizonDays,
    currentCash,
    endingCash: balance,
    lowestCash,
    lowestDate,
    shortfallDate,
    scheduledIncome,
    scheduledExpenses,
    estimatedIncome,
    estimatedExpenses,
    loansDue,
    historyDays,
    confidence: historyDays >= 60 ? "high" : historyDays >= 30 ? "medium" : "low",
    points,
    events,
  };
}
