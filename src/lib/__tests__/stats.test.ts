import { describe, expect, it } from "vitest";
import { computeStats } from "@/lib/stats";
import type {
  Entry,
  MomoAdvanceTransaction,
  SavingsContribution,
  LoanTransaction,
} from "@/lib/types";

const entry = (
  id: string,
  type: Entry["type"],
  amount: number,
  date: string,
  cat: string,
  tag: Entry["tag"] = "Personal"
): Entry => ({
  id,
  type,
  amount,
  date,
  cat,
  sourceCat: type === "expense" ? "kasharts" : null,
  tag,
  note: "",
  receiptPath: null,
});

describe("computeStats", () => {
  it("groups the current month and compares it with the prior month", () => {
    const stats = computeStats(
      [
        entry("1", "income", 1_200_000, "2026-08-01", "dbb"),
        entry("2", "income", 300_000, "2026-08-02", "kasharts"),
        entry("3", "expense", 90_000, "2026-08-03", "food"),
        entry("4", "expense", 60_000, "2026-08-04", "transport", "Business"),
        entry("5", "income", 1_000_000, "2026-07-01", "dbb"),
        entry("6", "expense", 100_000, "2026-07-02", "food"),
      ],
      new Date("2026-08-15T12:00:00.000Z")
    );

    expect(stats.incomeByCategoryKey).toEqual({ dbb: 1_200_000, kasharts: 300_000 });
    expect(stats.expenseByCategoryKey).toEqual({ food: 90_000, transport: 60_000 });
    expect(stats.businessVsPersonal).toEqual({ business: 60_000, personal: 90_000 });
    expect(stats.mom.incomeChangePct).toBe(50);
    expect(stats.mom.expenseChangePct).toBe(50);
  });

  it("includes savings and repayments in cash outflow without double-counting withdrawals", () => {
    const contributions: SavingsContribution[] = [
      { id: "s1", goalId: "g1", amount: 200_000, note: "", date: "2026-08-05", linkedCat: "dbb" },
      { id: "s2", goalId: "g1", amount: -50_000, note: "", date: "2026-08-06", linkedCat: "food" },
    ];
    const momo: MomoAdvanceTransaction[] = [
      { id: "m1", kind: "repayment", amount: 75_000, date: "2026-08-07", note: "", linkedCat: "dbb", sourceEntryId: null },
      { id: "m2", kind: "advance", amount: 500_000, date: "2026-08-01", note: "", linkedCat: null, sourceEntryId: null },
    ];
    const loans: LoanTransaction[] = [
      { id: "l1", loanId: "loan-1", kind: "repayment", amount: 40_000, date: "2026-08-08", linkedCat: "dbb", note: "" },
    ];

    const stats = computeStats(
      [entry("1", "expense", 100_000, "2026-08-03", "food")],
      new Date("2026-08-15T12:00:00.000Z"),
      contributions,
      momo,
      loans
    );

    expect(stats.savingsThisMonth).toBe(150_000);
    expect(stats.momoRepaymentsThisMonth).toBe(75_000);
    expect(stats.loanRepaymentsThisMonth).toBe(40_000);
    expect(stats.mom.expenseThisMonth).toBe(365_000);
    expect(stats.mom.expenseChangePct).toBeNull();
  });

  it("reports zero change when both months are empty", () => {
    const stats = computeStats([], new Date("2026-08-15T12:00:00.000Z"));
    expect(stats.mom.incomeChangePct).toBe(0);
    expect(stats.mom.expenseChangePct).toBe(0);
  });
});
