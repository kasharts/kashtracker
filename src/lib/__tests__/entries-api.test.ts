import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  storageFrom: vi.fn(),
  insert: vi.fn(),
  select: vi.fn(),
  single: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mocks.getUser },
    from: mocks.from,
    storage: { from: mocks.storageFrom },
    rpc: mocks.rpc,
  })),
}));

import { POST } from "@/app/api/entries/route";

function validEntryForm() {
  const form = new FormData();
  form.set("type", "expense");
  form.set("cat", "food");
  form.set("source_cat", "kasharts");
  form.set("amount", "21000");
  form.set("note", "Lunch");
  form.set("tag", "Personal");
  form.set("date", "2026-07-25");
  return form;
}

describe("POST /api/entries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
    });
    mocks.single.mockResolvedValue({
      data: { id: "entry-1" },
      error: null,
    });
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    mocks.select.mockReturnValue({ single: mocks.single });
    mocks.insert.mockReturnValue({ select: mocks.select });
    mocks.from.mockImplementation((table: string) => {
      if (table === "entries") return { insert: mocks.insert };
      throw new Error(`Unexpected table: ${table}`);
    });
  });

  it("rejects an unauthenticated save with a useful response", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });

    const response = await POST(
      new Request("http://localhost/api/entries", {
        method: "POST",
        body: validEntryForm(),
      })
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: "Please sign in again.",
    });
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("validates malformed amounts before touching the database", async () => {
    const form = validEntryForm();
    form.set("amount", "0");

    const response = await POST(
      new Request("http://localhost/api/entries", {
        method: "POST",
        body: form,
      })
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Enter an amount greater than 0.",
    });
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("requires a funding wallet for expenses", async () => {
    const form = validEntryForm();
    form.delete("source_cat");

    const response = await POST(
      new Request("http://localhost/api/entries", {
        method: "POST",
        body: form,
      })
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Choose which income wallet is paying.",
    });
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("saves a valid entry and confirms its id", async () => {
    const response = await POST(
      new Request("http://localhost/api/entries", {
        method: "POST",
        body: validEntryForm(),
      })
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ id: "entry-1" });
    expect(mocks.insert).toHaveBeenCalledWith({
      user_id: "user-1",
      type: "expense",
      cat: "food",
      source_cat: "kasharts",
      amount: 21000,
      note: "Lunch",
      tag: "Personal",
      date: "2026-07-25",
      receipt_path: null,
    });
  });

  it("returns the wallet shortfall when an expense would overdraw it", async () => {
    mocks.single.mockResolvedValue({
      data: null,
      error: {
        code: "P0001",
        message: "This change would overdraw the Kash Arts wallet by UGX 6,000.",
      },
    });

    const response = await POST(
      new Request("http://localhost/api/entries", {
        method: "POST",
        body: validEntryForm(),
      })
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "This change would overdraw the Kash Arts wallet by UGX 6,000.",
    });
  });
});
