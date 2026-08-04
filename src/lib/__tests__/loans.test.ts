import { describe, expect, it } from "vitest";
import { loanSummary, loanSummariesById, loanWalletMovementByCat } from "../data/loans";
import type { LoanTransaction } from "../types";

const transactions: LoanTransaction[] = [
  { id: "1", loanId: "fido", kind: "disbursement", amount: 500_000, date: "2026-08-01", linkedCat: "kasharts", note: "" },
  { id: "2", loanId: "fido", kind: "fee", amount: 50_000, date: "2026-08-01", linkedCat: null, note: "" },
  { id: "3", loanId: "fido", kind: "interest", amount: 20_000, date: "2026-08-02", linkedCat: null, note: "" },
  { id: "4", loanId: "fido", kind: "repayment", amount: 200_000, date: "2026-08-03", linkedCat: "salary", note: "" },
  { id: "5", loanId: "friend", kind: "disbursement", amount: 100_000, date: "2026-08-04", linkedCat: "salary", note: "" },
];

describe("general loan accounting", () => {
  it("separates debt charges from cash movement", () => {
    expect(loanSummary(transactions)).toEqual({
      borrowed: 600_000,
      charges: 70_000,
      repaid: 200_000,
      outstanding: 470_000,
      cashImpact: 400_000,
    });
  });

  it("summarizes each lender independently", () => {
    expect(loanSummariesById(transactions).fido.outstanding).toBe(370_000);
    expect(loanSummariesById(transactions).friend.outstanding).toBe(100_000);
  });

  it("adds disbursements and deducts repayments from their selected wallets", () => {
    expect(loanWalletMovementByCat(transactions)).toEqual({
      kasharts: 500_000,
      salary: -100_000,
    });
  });
});
