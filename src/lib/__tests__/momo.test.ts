import { describe, expect, it } from "vitest";
import { parseMomoSms } from "../momo";

describe("parseMomoSms", () => {
  it("parses received mobile money as income", () => {
    expect(
      parseMomoSms("You have received UGX 125,000 from Jane Doe on 24/07/2026")
    ).toMatchObject({
      type: "income",
      amount: 125000,
      note: "From Jane Doe",
      date: "2026-07-24",
    });
  });

  it("parses sent mobile money as an expense", () => {
    expect(
      parseMomoSms("You have sent UGX 42,500 to John Smith on 23-07-26")
    ).toMatchObject({
      type: "expense",
      amount: 42500,
      note: "To John Smith",
      date: "2026-07-23",
    });
  });

  it("returns null when no amount is present", () => {
    expect(parseMomoSms("Your mobile money balance is available.")).toBeNull();
  });
});
