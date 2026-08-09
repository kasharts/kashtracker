export type EntryType = "income" | "expense";

export type EntryTag = "Personal" | "Business";

// `cat` is a free-form key (e.g. "dbb", "food", or a user-defined slug like
// "freelance") that references a row in the user's `categories` table.
// It's no longer a fixed enum — see src/lib/data/categories.ts.
export interface Entry {
  id: string;
  type: EntryType;
  cat: string;
  sourceCat: string | null; // income wallet funding an expense
  amount: number; // UGX, integer
  note: string;
  tag: EntryTag;
  date: string; // ISO date
  receiptPath: string | null; // path in the "receipts" Supabase Storage bucket
  recurringRuleId?: string | null;
  createdAt?: string;
}

export interface Category {
  id: string;
  type: EntryType;
  key: string;
  label: string;
  icon: string; // key into ICON_MAP, see src/lib/icons.ts
  color: string; // hex
  sortOrder: number;
}

export interface Budget {
  id: string;
  cat: string; // expense category key
  amount: number; // monthly budget, UGX
}

export interface WalletTransfer {
  id: string;
  fromCat: string;
  toCat: string;
  amount: number;
  date: string;
  note: string;
}

export type LenderType =
  | "person"
  | "business"
  | "organization"
  | "app"
  | "bank"
  | "other";

export type LoanTransactionKind =
  | "disbursement"
  | "interest"
  | "fee"
  | "repayment";

export interface Loan {
  id: string;
  lenderName: string;
  lenderType: LenderType;
  reference: string;
  purpose: string;
  dueDate: string | null;
  archivedAt: string | null;
}

export interface LoanTransaction {
  id: string;
  loanId: string;
  kind: LoanTransactionKind;
  amount: number;
  date: string;
  linkedCat: string | null;
  note: string;
}

export interface LoanSummary {
  borrowed: number;
  charges: number;
  repaid: number;
  outstanding: number;
  cashImpact: number;
}

export type BillFrequency = "once" | "weekly" | "monthly" | "yearly";

export interface Bill {
  id: string;
  name: string;
  amount: number;
  cat: string;
  sourceCat: string;
  frequency: BillFrequency;
  dueDate: string;
  anchorDay: number;
  reminderDays: number;
  note: string;
  tag: EntryTag;
  active: boolean;
}

export interface BillPayment {
  id: string;
  billId: string;
  dueDate: string;
  actionDate: string;
  status: "paid" | "skipped";
  amount: number;
  entryId: string | null;
}

export type RecurringFrequency = "weekly" | "monthly";

export interface RecurringRule {
  id: string;
  type: EntryType;
  cat: string;
  sourceCat: string | null;
  amount: number;
  note: string;
  tag: EntryTag;
  frequency: RecurringFrequency;
  nextRunDate: string; // ISO date — next occurrence still to be created
  active: boolean;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number; // UGX
  targetDate: string | null; // ISO date
}

export interface SavingsContribution {
  id: string;
  goalId: string;
  amount: number; // UGX, positive = deposit, negative = withdrawal
  note: string;
  date: string; // ISO date
  // For a deposit: the income category key the money was drawn from.
  // For a withdrawal: the expense category key the money is earmarked for.
  // Nullable only for contributions logged before this field existed.
  linkedCat: string | null;
}

export type MomoAdvanceTransactionKind = "advance" | "repayment" | "fee";

export interface MomoAdvanceTransaction {
  id: string;
  kind: MomoAdvanceTransactionKind;
  amount: number;
  date: string;
  note: string;
  linkedCat: string | null;
  sourceEntryId: string | null;
}
