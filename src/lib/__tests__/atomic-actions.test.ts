import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mocks.getUser },
    rpc: mocks.rpc,
  })),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { addContribution } from "@/lib/actions/savings";
import { makeMomoRepayment } from "@/lib/actions/momo-advance";
import { addLoanTransaction, createLoan } from "@/lib/actions/loans";
import { payBill, skipBill } from "@/lib/actions/bills";

describe("atomic financial actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mocks.rpc.mockResolvedValue({ data: "new-id", error: null });
  });

  it("routes a savings deposit through the atomic database function", async () => {
    const form = new FormData();
    form.set("amount", "250000.4");
    form.set("kind", "deposit");
    form.set("note", "Emergency fund");
    form.set("date", "2026-08-03");
    form.set("linked_cat", "dbb");

    await expect(addContribution("goal-1", {}, form)).resolves.toEqual({});
    expect(mocks.rpc).toHaveBeenCalledWith("add_savings_contribution_atomic", {
      p_goal_id: "goal-1",
      p_amount: 250000,
      p_kind: "deposit",
      p_note: "Emergency fund",
      p_date: "2026-08-03",
      p_linked_cat: "dbb",
    });
  });

  it("routes a MoMo repayment through the atomic database function", async () => {
    const form = new FormData();
    form.set("amount", "75000");
    form.set("date", "2026-08-03");
    form.set("linked_cat", "kasharts");
    form.set("note", "Partial repayment");

    const result = await makeMomoRepayment({}, form);

    expect(result).toEqual({ message: "UGX 75,000 repayment recorded." });
    expect(mocks.rpc).toHaveBeenCalledWith("make_momo_repayment_atomic", {
      p_amount: 75000,
      p_date: "2026-08-03",
      p_linked_cat: "kasharts",
      p_note: "Partial repayment",
    });
  });

  it("creates a loan and its initial cash movement atomically", async () => {
    const form = new FormData();
    form.set("lender_name", "Fido");
    form.set("lender_type", "app");
    form.set("amount", "500000");
    form.set("fee", "50000");
    form.set("date", "2026-08-04");
    form.set("due_date", "2026-09-04");
    form.set("linked_cat", "kasharts");
    form.set("reference", "FD-123");
    form.set("purpose", "Equipment");
    form.set("note", "Received by MoMo");

    await createLoan({}, form);

    expect(mocks.rpc).toHaveBeenCalledWith("create_general_loan_atomic", {
      p_lender_name: "Fido",
      p_lender_type: "app",
      p_amount: 500000,
      p_fee: 50000,
      p_date: "2026-08-04",
      p_due_date: "2026-09-04",
      p_linked_cat: "kasharts",
      p_reference: "FD-123",
      p_purpose: "Equipment",
      p_note: "Received by MoMo",
    });
  });

  it("routes a general-loan repayment through the balance-checked function", async () => {
    const form = new FormData();
    form.set("amount", "125000");
    form.set("date", "2026-08-05");
    form.set("linked_cat", "kasharts");
    form.set("note", "First payment");

    await addLoanTransaction("loan-1", "repayment", {}, form);

    expect(mocks.rpc).toHaveBeenCalledWith("add_general_loan_transaction_atomic", {
      p_loan_id: "loan-1",
      p_kind: "repayment",
      p_amount: 125000,
      p_date: "2026-08-05",
      p_linked_cat: "kasharts",
      p_note: "First payment",
    });
  });

  it("pays a bill through the atomic expense-and-payment function", async () => {
    const form = new FormData();
    form.set("action_date", "2026-08-04");
    await payBill("bill-1", {}, form);
    expect(mocks.rpc).toHaveBeenCalledWith("pay_bill_atomic", {
      p_bill_id: "bill-1",
      p_action_date: "2026-08-04",
    });
  });

  it("skips one bill occurrence atomically", async () => {
    const form = new FormData();
    form.set("action_date", "2026-08-04");
    await skipBill("bill-1", {}, form);
    expect(mocks.rpc).toHaveBeenCalledWith("skip_bill_atomic", {
      p_bill_id: "bill-1",
      p_action_date: "2026-08-04",
    });
  });
});
