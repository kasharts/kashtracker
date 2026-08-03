import { describe, expect, it } from "vitest";
import {
  externalAssistantEnabled,
  summarizeEntriesForExternal,
} from "@/lib/assistant-privacy";

describe("assistant privacy", () => {
  it("requires an explicit external-processing opt-in and an API key", () => {
    expect(externalAssistantEnabled(undefined, "key")).toBe(false);
    expect(externalAssistantEnabled(true, "key")).toBe(false);
    expect(externalAssistantEnabled(false, undefined)).toBe(false);
    expect(externalAssistantEnabled(false, "key")).toBe(true);
  });

  it("never includes transaction notes in external summaries", () => {
    const privateEntry = {
      type: "expense",
      cat: "medical",
      amount: 50000,
      tag: "Personal",
      date: "2026-08-03",
      note: "Private diagnosis",
    };
    const summary = summarizeEntriesForExternal([privateEntry]);

    expect(summary).toContain("medical");
    expect(summary).not.toContain("Private diagnosis");
  });
});
