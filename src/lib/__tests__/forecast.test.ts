import { describe, expect, it } from "vitest";
import { buildCashFlowForecast, calculatePortfolioCash, todayInKampala } from "../forecast";
import type { Entry, Loan, LoanTransaction, RecurringRule } from "../types";

const entry = (id: string, type: Entry["type"], amount: number, date: string, recurringRuleId: string | null = null): Entry => ({
  id, type, amount, date, cat: type === "income" ? "salary" : "food",
  sourceCat: type === "expense" ? "salary" : null, note: "", tag: "Personal",
  receiptPath: null, recurringRuleId,
});

const recurring: RecurringRule[] = [
  { id: "income-rule", type: "income", cat: "salary", sourceCat: null, amount: 100_000, note: "Monthly retainer", tag: "Business", frequency: "monthly", nextRunDate: "2026-08-15", active: true },
  { id: "expense-rule", type: "expense", cat: "transport", sourceCat: "salary", amount: 20_000, note: "Weekly transport", tag: "Personal", frequency: "weekly", nextRunDate: "2026-08-08", active: true },
];

const loans: Loan[] = [
  { id: "fido", lenderName: "Fido", lenderType: "app", reference: "", purpose: "", dueDate: "2026-08-20", archivedAt: null },
];

const loanTransactions: LoanTransaction[] = [
  { id: "l1", loanId: "fido", kind: "disbursement", amount: 500_000, date: "2026-07-20", linkedCat: "salary", note: "" },
  { id: "l2", loanId: "fido", kind: "fee", amount: 50_000, date: "2026-07-20", linkedCat: null, note: "" },
  { id: "l3", loanId: "fido", kind: "repayment", amount: 100_000, date: "2026-07-25", linkedCat: "salary", note: "" },
];

describe("cash-flow forecasting", () => {
  it("combines recent daily patterns, recurring rules, and loans due", () => {
    const forecast = buildCashFlowForecast({
      currentCash: 1_000_000,
      entries: [
        entry("i1", "income", 90_000, "2026-07-02"),
        entry("e1", "expense", 45_000, "2026-07-10"),
      ],
      recurringRules: recurring,
      loans,
      loanTransactions,
      today: "2026-08-01",
      horizonDays: 30,
    });

    expect(forecast.scheduledIncome).toBe(100_000);
    expect(forecast.scheduledExpenses).toBe(80_000);
    expect(forecast.estimatedIncome).toBe(90_000);
    expect(forecast.estimatedExpenses).toBe(45_000);
    expect(forecast.loansDue).toBe(450_000);
    expect(forecast.endingCash).toBe(615_000);
    expect(forecast.shortfallDate).toBeNull();
    expect(forecast.confidence).toBe("medium");
  });

  it("does not count generated recurring entries again in the daily estimate", () => {
    const forecast = buildCashFlowForecast({
      currentCash: 100_000,
      entries: [entry("generated", "expense", 300_000, "2026-07-15", "rule-1")],
      recurringRules: [], loans: [], loanTransactions: [],
      today: "2026-08-01", horizonDays: 30,
    });
    expect(forecast.estimatedExpenses).toBe(0);
    expect(forecast.endingCash).toBe(100_000);
  });

  it("places overdue debt at today and identifies the first cash gap", () => {
    const forecast = buildCashFlowForecast({
      currentCash: 200_000, entries: [], recurringRules: [], loans: [{ ...loans[0], dueDate: "2026-07-20" }],
      loanTransactions, today: "2026-08-01", horizonDays: 30,
    });
    expect(forecast.shortfallDate).toBe("2026-08-01");
    expect(forecast.lowestCash).toBe(-250_000);
  });

  it("calculates spendable portfolio cash without treating debt as income", () => {
    expect(calculatePortfolioCash(
      [entry("income", "income", 1_000_000, "2026-08-01"), entry("expense", "expense", 200_000, "2026-08-01")],
      [{ id: "s1", goalId: "g1", amount: 100_000, note: "", date: "2026-08-01", linkedCat: "salary" }],
      [{ id: "m1", kind: "advance", amount: 50_000, date: "2026-08-01", note: "", linkedCat: null, sourceEntryId: null }],
      loanTransactions
    )).toBe(1_150_000);
  });

  it("uses Kampala's calendar date", () => {
    expect(todayInKampala(new Date("2026-08-03T22:30:00.000Z"))).toBe("2026-08-04");
  });

  it("includes fixed bills due within the horizon", () => {
    const forecast = buildCashFlowForecast({
      currentCash: 500_000, entries: [], recurringRules: [], loans: [], loanTransactions: [],
      bills: [{ id: "rent", name: "Rent", amount: 300_000, cat: "rent", sourceCat: "salary", frequency: "monthly", dueDate: "2026-08-10", anchorDay: 10, reminderDays: 3, note: "", tag: "Personal", active: true }],
      today: "2026-08-01", horizonDays: 30,
    });
    expect(forecast.scheduledExpenses).toBe(300_000);
    expect(forecast.endingCash).toBe(200_000);
    expect(forecast.events[0]).toMatchObject({ kind: "bill-due", date: "2026-08-10", amount: 300_000 });
  });
});
