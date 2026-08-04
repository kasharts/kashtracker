import { describe, expect, it } from "vitest";
import { billOccurrences, nextBillDate } from "../data/bills";
import type { Bill, BillPayment } from "../types";

const monthly: Bill = {
  id: "rent", name: "Rent", amount: 600_000, cat: "rent", sourceCat: "kasharts",
  frequency: "monthly", dueDate: "2026-01-31", anchorDay: 31, reminderDays: 5,
  note: "", tag: "Business", active: true,
};

describe("bill scheduling", () => {
  it("preserves month-end billing across short months", () => {
    expect(nextBillDate("2026-01-31", "monthly", 31)).toBe("2026-02-28");
    expect(nextBillDate("2026-02-28", "monthly", 31)).toBe("2026-03-31");
    expect(nextBillDate("2028-01-31", "monthly", 31)).toBe("2028-02-29");
  });

  it("supports weekly, yearly, and one-time bills", () => {
    expect(nextBillDate("2026-12-29", "weekly", 29)).toBe("2027-01-05");
    expect(nextBillDate("2028-02-29", "yearly", 29)).toBe("2029-02-28");
    expect(nextBillDate("2026-08-04", "once", 4)).toBeNull();
  });

  it("combines projected and completed calendar occurrences", () => {
    const bill = { ...monthly, dueDate: "2026-08-31" };
    const payments: BillPayment[] = [{
      id: "p1", billId: "rent", dueDate: "2026-07-31", actionDate: "2026-07-30",
      status: "paid", amount: 600_000, entryId: "entry-1",
    }];
    expect(billOccurrences([bill], payments, "2026-07-01", "2026-08-31")).toEqual([
      { billId: "rent", name: "Rent", amount: 600_000, dueDate: "2026-07-31", current: false, status: "paid" },
      { billId: "rent", name: "Rent", amount: 600_000, dueDate: "2026-08-31", current: true, status: "scheduled" },
    ]);
  });
});
