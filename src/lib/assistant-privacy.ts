export interface ExternalEntrySummary {
  type: string;
  cat: string;
  amount: number;
  tag: string;
  date: string;
}

// External processing is opt-in. Missing or malformed preferences stay local.
export function externalAssistantEnabled(
  localOnly: unknown,
  apiKey: string | undefined
): boolean {
  return localOnly === false && Boolean(apiKey);
}

// Notes are intentionally omitted because they can contain names, locations,
// or other context that is unnecessary for financial calculations.
export function summarizeEntriesForExternal(
  entries: ExternalEntrySummary[]
): string {
  if (entries.length === 0) return "No entries recorded yet.";
  return entries
    .map(
      (entry) =>
        `${entry.date} | ${entry.type} | ${entry.cat} | UGX ${entry.amount} | ${entry.tag}`
    )
    .join("\n");
}
