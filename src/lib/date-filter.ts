const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function currentMonthValue(today = new Date()): string {
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
}

export function normalizeMonth(value: string | undefined, today = new Date()): string {
  return value && MONTH_PATTERN.test(value) ? value : currentMonthValue(today);
}

export function dateForMonth(month: string): Date {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 15, 12);
}

export function isInMonth(isoDate: string, month: string): boolean {
  return isoDate.slice(0, 7) === month;
}

export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("en-UG", {
    month: "long",
    year: "numeric",
  }).format(dateForMonth(month));
}
