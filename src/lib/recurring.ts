import type { RecurringFrequency } from "@/lib/types";

// Pure date-math helper shared by the data layer and server actions.
// Works on YYYY-MM-DD strings and avoids timezone drift by constructing
// dates from explicit y/m/d parts rather than parsing with `new Date(iso)`.
export function nextOccurrence(
  iso: string,
  frequency: RecurringFrequency
): string {
  const [y, m, d] = iso.split("-").map(Number);
  let date: Date;
  if (frequency === "weekly") {
    date = new Date(y, m - 1, d + 7);
  } else {
    // Clamp month-end rules to the target month's final day instead of
    // letting Date overflow (for example, January 31 -> March 3).
    const lastDayOfTargetMonth = new Date(y, m + 1, 0).getDate();
    date = new Date(y, m, Math.min(d, lastDayOfTargetMonth));
  }
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
