import { describe, expect, it } from "vitest";
import { nextOccurrence } from "@/lib/recurring";

describe("nextOccurrence", () => {
  it("moves weekly rules forward by seven days across a year boundary", () => {
    expect(nextOccurrence("2026-12-29", "weekly")).toBe("2027-01-05");
  });

  it("keeps the same day for ordinary monthly rules", () => {
    expect(nextOccurrence("2026-04-12", "monthly")).toBe("2026-05-12");
  });

  it("clamps month-end rules to the final day of the next month", () => {
    expect(nextOccurrence("2026-01-31", "monthly")).toBe("2026-02-28");
    expect(nextOccurrence("2028-01-31", "monthly")).toBe("2028-02-29");
    expect(nextOccurrence("2026-03-31", "monthly")).toBe("2026-04-30");
  });
});
