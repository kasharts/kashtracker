import { describe, expect, it } from "vitest";
import {
  answerFinancialQuestionLocally,
  type AssistantFallbackData,
} from "../assistant-fallback";

const data: AssistantFallbackData = {
  entries: [
    { type: "income", cat: "kasharts", amount: 1_000_000, date: "2026-07-01" },
    { type: "income", cat: "dbb", amount: 2_000_000, date: "2026-07-02" },
    { type: "expense", cat: "food", sourceCat: "kasharts", amount: 200_000, date: "2026-07-03" },
    { type: "expense", cat: "transport", amount: 100_000, date: "2026-07-04" },
  ],
  contributions: [
    { amount: 300_000, date: "2026-07-05", linked_cat: "kasharts" },
  ],
  momoTransactions: [
    { kind: "advance", amount: 500_000, date: "2026-07-01", linked_cat: null },
    { kind: "fee", amount: 50_000, date: "2026-07-02", linked_cat: null },
    {
      kind: "repayment",
      amount: 250_000,
      date: "2026-07-06",
      linked_cat: "kasharts",
    },
  ],
  transfers: [
    { from_cat: "kasharts", to_cat: "dbb", amount: 100_000, date: "2026-07-07" },
  ],
  loans: [
    { id: "loan-1", lender_name: "Fido", lender_type: "app", due_date: "2026-08-01" },
  ],
  loanTransactions: [
    { loan_id: "loan-1", kind: "disbursement", amount: 400_000, date: "2026-07-08", linked_cat: "kasharts" },
    { loan_id: "loan-1", kind: "fee", amount: 40_000, date: "2026-07-08", linked_cat: null },
    { loan_id: "loan-1", kind: "repayment", amount: 100_000, date: "2026-07-10", linked_cat: "kasharts" },
  ],
  bills: [
    { name: "Internet", amount: 120_000, due_date: "2026-07-12", active: true },
    { name: "Rent", amount: 600_000, due_date: "2026-07-20", active: true },
  ],
  categories: [
    { type: "income", key: "kasharts", label: "Kash Arts" },
    { type: "income", key: "dbb", label: "DBB Salary" },
    { type: "expense", key: "food", label: "Food" },
    { type: "expense", key: "transport", label: "Transport" },
  ],
};

const today = new Date(2026, 6, 15);

describe("local assistant answers", () => {
  it("includes expenses, savings, and repayments in monthly outflows", () => {
    expect(
      answerFinancialQuestionLocally(
        "How much did I spend this month?",
        data,
        today
      )
    ).toContain("UGX 950,000");
  });

  it("answers income category questions with the available wallet", () => {
    const answer = answerFinancialQuestionLocally(
      "How much has Kash Arts earned so far?",
      data,
      today
    );

    expect(answer).toContain("earned UGX 1,000,000");
    expect(answer).toContain("wallet balance is UGX 450,000");
  });

  it("treats savings as an expense category when comparing outflows", () => {
    expect(
      answerFinancialQuestionLocally(
        "What's my biggest expense category?",
        data,
        today
      )
    ).toBe("Savings is your biggest expense category this month at UGX 300,000.");
  });

  it("reports the current MoMo Advance debt", () => {
    expect(
      answerFinancialQuestionLocally("How much do I owe on MoMo Advance?", data, today)
    ).toContain("UGX 300,000");
  });

  it("reports a named general loan separately from MoMo Advance", () => {
    const answer = answerFinancialQuestionLocally("How much do I owe Fido?", data, today);
    expect(answer).toContain("Fido loan");
    expect(answer).toContain("UGX 340,000 outstanding");
  });

  it("reports upcoming and overdue bills locally", () => {
    const answer = answerFinancialQuestionLocally("What bills are due?", data, today);
    expect(answer).toContain("2 active bills");
    expect(answer).toContain("1 is overdue");
    expect(answer).toContain("Internet");
  });
});
