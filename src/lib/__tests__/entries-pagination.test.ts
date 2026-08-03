import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  range: vi.fn(),
  materializeDueRecurring: vi.fn(),
}));

vi.mock("@/lib/data/recurring", () => ({
  materializeDueRecurring: mocks.materializeDueRecurring,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => {
    const query = {
      select: vi.fn(),
      is: vi.fn(),
      order: vi.fn(),
      range: mocks.range,
    };
    query.select.mockReturnValue(query);
    query.is.mockReturnValue(query);
    query.order.mockReturnValue(query);
    return { from: vi.fn(() => query) };
  }),
}));

import { getAllEntries } from "@/lib/data/entries";

const row = (id: number) => ({
  id: String(id),
  type: "income",
  cat: "dbb",
  source_cat: null,
  amount: 1000,
  note: "",
  tag: "Personal",
  date: "2026-08-03",
  receipt_path: null,
});

describe("getAllEntries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.materializeDueRecurring.mockResolvedValue(false);
  });

  it("continues past Supabase's single-response row cap", async () => {
    mocks.range
      .mockResolvedValueOnce({
        data: Array.from({ length: 1000 }, (_, index) => row(index)),
        error: null,
      })
      .mockResolvedValueOnce({ data: [row(1000)], error: null });

    const entries = await getAllEntries();

    expect(entries).toHaveLength(1001);
    expect(mocks.range).toHaveBeenNthCalledWith(1, 0, 999);
    expect(mocks.range).toHaveBeenNthCalledWith(2, 1000, 1999);
  });

  it("surfaces database failures instead of pretending the ledger is empty", async () => {
    mocks.range.mockResolvedValueOnce({
      data: null,
      error: { message: "database unavailable", code: "08006" },
    });

    await expect(getAllEntries()).rejects.toThrow(
      /Financial data could not be loaded/
    );
  });
});
