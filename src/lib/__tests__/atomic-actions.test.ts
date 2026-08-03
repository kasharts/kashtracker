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
});
