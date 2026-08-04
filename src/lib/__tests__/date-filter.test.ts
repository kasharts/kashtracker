import { describe, expect, it } from "vitest";
import {
  currentMonthValue,
  dateForMonth,
  isInMonth,
  monthLabel,
  normalizeMonth,
} from "@/lib/date-filter";

describe("date filters", () => {
  it("normalizes invalid months to the current local month", () => {
    const today = new Date(2026, 7, 4, 12);
    expect(currentMonthValue(today)).toBe("2026-08");
    expect(normalizeMonth("bad", today)).toBe("2026-08");
    expect(normalizeMonth("2026-02", today)).toBe("2026-02");
  });

  it("matches ISO dates to a selected month", () => {
    expect(isInMonth("2026-08-31", "2026-08")).toBe(true);
    expect(isInMonth("2026-09-01", "2026-08")).toBe(false);
  });

  it("creates stable local dates and readable labels", () => {
    expect(dateForMonth("2026-01").getMonth()).toBe(0);
    expect(monthLabel("2026-08")).toContain("2026");
  });
});
