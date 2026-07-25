import { describe, expect, it } from "vitest";
import { availableByIncomeCat } from "../data/savings";
import { computeStats } from "../stats";
import type { Entry, SavingsContribution } from "../types";

const entries: Entry[] = [
  {
    id: "income-1",
    type: "income",
    cat: "salary",
    amount: 1_000_000,
    note: "",
    tag: "Personal",
    date: "2026-07-01",
    receiptPath: null,
  },
  {
    id: "expense-1",
    type: "expense",
    cat: "food",
    amount: 100_000,
    note: "",
    tag: "Personal",
    date: "2026-07-02",
    receiptPath: null,
  },
];

const contributions: SavingsContribution[] = [
  {
    id: "saving-1",
    goalId: "goal-1",
    amount: 250_000,
    note: "",
    date: "2026-07-03",
    linkedCat: "salary",
  },
  {
    id: "withdrawal-1",
    goalId: "goal-1",
    amount: -50_000,
    note: "",
    date: "2026-07-04",
    linkedCat: "food",
  },
];

describe("savings accounting", () => {
  it("deducts deposits from the originating income wallet", () => {
    expect(availableByIncomeCat(entries, contributions)).toEqual({
      salary: 750_000,
    });
  });

  it("treats net savings deposits as monthly outflows", () => {
    const stats = computeStats(entries, new Date("2026-07-15T12:00:00Z"), contributions);

    expect(stats.savingsThisMonth).toBe(200_000);
    expect(stats.mom.expenseThisMonth).toBe(300_000);
  });
});
