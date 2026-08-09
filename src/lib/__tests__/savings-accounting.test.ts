import { describe, expect, it } from "vitest";
import { availableByIncomeCat } from "../data/savings";
import { momoAdvanceSummary } from "../data/momo-advance";
import { computeStats } from "../stats";
import type {
  Entry,
  MomoAdvanceTransaction,
  SavingsContribution,
  WalletTransfer,
  LoanTransaction,
} from "../types";

const entries: Entry[] = [
  {
    id: "income-1",
    type: "income",
    cat: "salary",
    sourceCat: null,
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
    sourceCat: "salary",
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

const momoTransactions: MomoAdvanceTransaction[] = [
  {
    id: "advance-1",
    kind: "advance",
    amount: 300_000,
    date: "2026-07-05",
    note: "",
    linkedCat: null,
    sourceEntryId: null,
  },
  {
    id: "repayment-1",
    kind: "repayment",
    amount: 100_000,
    date: "2026-07-06",
    note: "",
    linkedCat: "salary",
    sourceEntryId: "income-1",
  },
  {
    id: "fee-1",
    kind: "fee",
    amount: 15_000,
    date: "2026-07-06",
    note: "",
    linkedCat: null,
    sourceEntryId: null,
  },
];

const transfers: WalletTransfer[] = [
  {
    id: "transfer-1",
    fromCat: "salary",
    toCat: "side-work",
    amount: 75_000,
    date: "2026-07-07",
    note: "Set aside side-work cash",
  },
];

const loanTransactions: LoanTransaction[] = [
  { id: "loan-in", loanId: "loan-1", kind: "disbursement", amount: 200_000, date: "2026-07-08", linkedCat: "salary", note: "" },
  { id: "loan-out", loanId: "loan-1", kind: "repayment", amount: 50_000, date: "2026-07-09", linkedCat: "side-work", note: "" },
];

describe("savings accounting", () => {
  it("deducts funded expenses and deposits from the income wallet", () => {
    expect(availableByIncomeCat(entries, contributions)).toEqual({
      salary: 650_000,
    });
  });

  it("does not charge expenses from before wallet funding to Kash Arts", () => {
    const legacyExpense: Entry = {
      id: "legacy-expense",
      type: "expense",
      cat: "food",
      sourceCat: "kasharts",
      amount: 900_000,
      note: "Recorded before wallet funding existed",
      tag: "Personal",
      date: "2026-07-01",
      receiptPath: null,
      createdAt: "2026-08-03T20:00:00.000Z",
    };
    const kashArtsIncome: Entry = {
      id: "kasharts-income",
      type: "income",
      cat: "kasharts",
      sourceCat: null,
      amount: 100_000,
      note: "",
      tag: "Business",
      date: "2026-08-09",
      receiptPath: null,
      createdAt: "2026-08-09T10:00:00.000Z",
    };

    expect(availableByIncomeCat([legacyExpense, kashArtsIncome], [])).toEqual({
      kasharts: 100_000,
    });
  });

  it("treats net savings deposits as monthly outflows", () => {
    const stats = computeStats(entries, new Date("2026-07-15T12:00:00Z"), contributions);

    expect(stats.savingsThisMonth).toBe(200_000);
    expect(stats.mom.expenseThisMonth).toBe(300_000);
  });

  it("tracks MoMo Advance as debt and cash rather than income", () => {
    expect(momoAdvanceSummary(momoTransactions)).toMatchObject({
      borrowed: 300_000,
      repaid: 100_000,
      fees: 15_000,
      outstanding: 215_000,
      cashImpact: 200_000,
    });
  });

  it("deducts loan repayments from the paying income wallet", () => {
    expect(
      availableByIncomeCat(entries, contributions, momoTransactions)
    ).toEqual({
      salary: 550_000,
    });
  });

  it("moves money between income wallets without changing total cash", () => {
    expect(
      availableByIncomeCat(entries, contributions, momoTransactions, transfers)
    ).toEqual({
      salary: 475_000,
      "side-work": 75_000,
    });
  });

  it("adds loan proceeds and deducts repayments from their selected wallets", () => {
    expect(
      availableByIncomeCat(entries, contributions, momoTransactions, transfers, loanTransactions)
    ).toEqual({
      salary: 675_000,
      "side-work": 25_000,
    });
  });

  it("includes MoMo repayments in monthly cash outflows", () => {
    const stats = computeStats(
      entries,
      new Date("2026-07-15T12:00:00Z"),
      contributions,
      momoTransactions
    );

    expect(stats.momoRepaymentsThisMonth).toBe(100_000);
    expect(stats.mom.expenseThisMonth).toBe(400_000);
  });
});
