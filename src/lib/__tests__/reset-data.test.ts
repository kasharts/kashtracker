import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
  storageFrom: vi.fn(),
  list: vi.fn(),
  remove: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mocks.getUser },
    rpc: mocks.rpc,
    storage: { from: mocks.storageFrom },
  })),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { resetAllData } from "@/lib/actions/auth";

describe("resetAllData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mocks.rpc.mockResolvedValue({ error: null });
    mocks.storageFrom.mockReturnValue({ list: mocks.list, remove: mocks.remove });
    mocks.list
      .mockResolvedValueOnce({
        data: [{ name: "one.jpg" }, { name: "two.pdf" }],
        error: null,
      })
      .mockResolvedValueOnce({ data: [], error: null });
    mocks.remove.mockResolvedValue({ error: null });
  });

  it("resets every database record before removing receipt files", async () => {
    await resetAllData();

    expect(mocks.rpc).toHaveBeenCalledWith("reset_financial_data");
    expect(mocks.remove).toHaveBeenCalledWith([
      "user-1/one.jpg",
      "user-1/two.pdf",
    ]);
    expect(mocks.rpc.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.remove.mock.invocationCallOrder[0]
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("does not remove receipts when the transactional reset fails", async () => {
    mocks.rpc.mockResolvedValue({ error: { message: "database unavailable" } });

    await expect(resetAllData()).rejects.toThrow(
      "Could not reset your data: database unavailable"
    );
    expect(mocks.remove).not.toHaveBeenCalled();
  });
});
