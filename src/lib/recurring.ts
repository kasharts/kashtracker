import type { RecurringFrequency } from "@/lib/types";

// Pure date-math helper shared by the data layer and server actions.
// Works on YYYY-MM-DD strings and avoids timezone drift by constructing
// dates from explicit y/m/d parts rather than parsing with `new Date(iso)`.
export function nextOccurrence(
  iso: string,
  frequency: RecurringFrequency
): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = frequency === "weekly" ? new Date(y, m - 1, d + 7) : new Date(y, m, d);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
