import { formatUGX } from "@/lib/format";

export interface AssistantEntry {
  type: string;
  cat: string;
  amount: number;
  date: string;
  sourceCat?: string | null;
}

export interface AssistantContribution {
  amount: number;
  date: string;
  linked_cat: string | null;
}

export interface AssistantMomoTransaction {
  kind: string;
  amount: number;
  date: string;
  linked_cat: string | null;
}

export interface AssistantTransfer {
  from_cat: string;
  to_cat: string;
  amount: number;
  date: string;
}

export interface AssistantLoan {
  id: string;
  lender_name: string;
  lender_type: string;
  due_date: string | null;
}

export interface AssistantLoanTransaction {
  loan_id: string;
  kind: string;
  amount: number;
  date: string;
  linked_cat: string | null;
}

export interface AssistantBill {
  name: string;
  amount: number;
  due_date: string;
  active: boolean;
}

export interface AssistantCategory {
  type: string;
  key: string;
  label: string;
}

export interface AssistantFallbackData {
  entries: AssistantEntry[];
  contributions: AssistantContribution[];
  momoTransactions: AssistantMomoTransaction[];
  transfers: AssistantTransfer[];
  loans: AssistantLoan[];
  loanTransactions: AssistantLoanTransaction[];
  bills: AssistantBill[];
  categories: AssistantCategory[];
}

function monthKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Africa/Kampala",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return `${year}-${month}`;
}

function dateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function normalizedQuestion(question: string): string {
  return question.toLowerCase().replace(/[’']/g, "").replace(/\s+/g, " ").trim();
}

function sumAmounts<T extends { amount: number }>(items: T[]): number {
  return items.reduce((total, item) => total + item.amount, 0);
}

function joinBreakdown(parts: { label: string; amount: number }[]): string {
  const included = parts.filter((part) => part.amount !== 0);
  if (included.length === 0) return "";
  return ` That includes ${included
    .map((part) => `${formatUGX(part.amount)} ${part.label}`)
    .join(", ")}.`;
}

export function answerFinancialQuestionLocally(
  question: string,
  data: AssistantFallbackData,
  today = new Date()
): string {
  const normalized = normalizedQuestion(question);
  const currentMonth = monthKey(today);
  const currentDate = dateKey(today);
  const thisMonthEntries = data.entries.filter(
    (entry) => entry.date.slice(0, 7) === currentMonth
  );
  const thisMonthContributions = data.contributions.filter(
    (contribution) => contribution.date.slice(0, 7) === currentMonth
  );
  const thisMonthMomo = data.momoTransactions.filter(
    (transaction) => transaction.date.slice(0, 7) === currentMonth
  );
  const thisMonthLoans = data.loanTransactions.filter(
    (transaction) => transaction.date.slice(0, 7) === currentMonth
  );

  const ordinaryExpensesThisMonth = sumAmounts(
    thisMonthEntries.filter((entry) => entry.type === "expense")
  );
  const netSavingsThisMonth = sumAmounts(thisMonthContributions);
  const repaymentsThisMonth = sumAmounts(
    thisMonthMomo.filter((transaction) => transaction.kind === "repayment")
  );
  const loanRepaymentsThisMonth = sumAmounts(
    thisMonthLoans.filter((transaction) => transaction.kind === "repayment")
  );
  const outflowsThisMonth = Math.max(
    ordinaryExpensesThisMonth + netSavingsThisMonth + repaymentsThisMonth + loanRepaymentsThisMonth,
    0
  );

  if (
    (normalized.includes("spend") ||
      normalized.includes("spent") ||
      normalized.includes("outflow")) &&
    (normalized.includes("month") || normalized.includes("so far"))
  ) {
    return `You have had ${formatUGX(
      outflowsThisMonth
    )} in outflows this month.${joinBreakdown([
      { label: "ordinary spending", amount: ordinaryExpensesThisMonth },
      { label: "net savings", amount: netSavingsThisMonth },
      { label: "MoMo Advance repayments", amount: repaymentsThisMonth },
      { label: "general loan repayments", amount: loanRepaymentsThisMonth },
    ])}`;
  }

  if (normalized.includes("bill") || (normalized.includes("due") && !normalized.includes("loan"))) {
    const activeBills = data.bills.filter((bill) => bill.active).sort((a, b) => a.due_date.localeCompare(b.due_date));
    if (activeBills.length === 0) return "You have no active bills scheduled.";
    const overdue = activeBills.filter((bill) => bill.due_date < currentDate);
    const total = sumAmounts(activeBills);
    const next = activeBills[0];
    return `You have ${activeBills.length} active ${activeBills.length === 1 ? "bill" : "bills"} totalling ${formatUGX(total)} per current occurrence. ${overdue.length ? `${overdue.length} ${overdue.length === 1 ? "is" : "are"} overdue. ` : ""}Next is ${next.name} for ${formatUGX(next.amount)} due ${next.due_date}.`;
  }

  const matchingIncomeCategory = data.categories.find(
    (category) =>
      category.type === "income" &&
      (normalized.includes(category.label.toLowerCase()) ||
        normalized.includes(category.key.toLowerCase()))
  );
  if (
    matchingIncomeCategory &&
    (normalized.includes("earn") ||
      normalized.includes("income") ||
      normalized.includes("wallet") ||
      normalized.includes("balance"))
  ) {
    const earned = sumAmounts(
      data.entries.filter(
        (entry) =>
          entry.type === "income" && entry.cat === matchingIncomeCategory.key
      )
    );
    const saved = sumAmounts(
      data.contributions.filter(
        (contribution) =>
          contribution.amount > 0 &&
          contribution.linked_cat === matchingIncomeCategory.key
      )
    );
    const repaid = sumAmounts(
      data.momoTransactions.filter(
        (transaction) =>
          transaction.kind === "repayment" &&
          transaction.linked_cat === matchingIncomeCategory.key
      )
    );
    const transferredOut = sumAmounts(
      data.transfers.filter((transfer) => transfer.from_cat === matchingIncomeCategory.key)
    );
    const transferredIn = sumAmounts(
      data.transfers.filter((transfer) => transfer.to_cat === matchingIncomeCategory.key)
    );
    const loanMovement = data.loanTransactions.reduce((total, transaction) => {
      if (transaction.linked_cat !== matchingIncomeCategory.key) return total;
      if (transaction.kind === "disbursement") return total + transaction.amount;
      if (transaction.kind === "repayment") return total - transaction.amount;
      return total;
    }, 0);
    const spent = sumAmounts(
      data.entries.filter(
        (entry) =>
          entry.type === "expense" &&
          entry.sourceCat === matchingIncomeCategory.key
      )
    );
    const available = earned + transferredIn - transferredOut + loanMovement - spent - saved - repaid;
    return `${matchingIncomeCategory.label} has earned ${formatUGX(
      earned
    )} so far. Its available wallet balance is ${formatUGX(
      available
    )} after spending, transfers, savings, and loan repayments.`;
  }

  if (
    normalized.includes("biggest") &&
    normalized.includes("expense") &&
    normalized.includes("categor")
  ) {
    const totals = new Map<string, number>();
    for (const entry of thisMonthEntries) {
      if (entry.type !== "expense") continue;
      totals.set(entry.cat, (totals.get(entry.cat) ?? 0) + entry.amount);
    }
    if (netSavingsThisMonth > 0) totals.set("__savings", netSavingsThisMonth);
    if (repaymentsThisMonth > 0) totals.set("__momo", repaymentsThisMonth);

    const biggest = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!biggest) return "You have no expense outflows recorded this month.";

    const label =
      biggest[0] === "__savings"
        ? "Savings"
        : biggest[0] === "__momo"
          ? "MoMo Advance repayments"
          : (data.categories.find(
              (category) =>
                category.type === "expense" && category.key === biggest[0]
            )?.label ?? biggest[0]);
    return `${label} is your biggest expense category this month at ${formatUGX(
      biggest[1]
    )}.`;
  }

  const borrowed = sumAmounts(
    data.momoTransactions.filter((transaction) => transaction.kind === "advance")
  );
  const fees = sumAmounts(
    data.momoTransactions.filter((transaction) => transaction.kind === "fee")
  );
  const repaid = sumAmounts(
    data.momoTransactions.filter(
      (transaction) => transaction.kind === "repayment"
    )
  );
  const momoOutstanding = Math.max(borrowed + fees - repaid, 0);

  if (
    normalized.includes("momo") ||
    normalized.includes("advance")
  ) {
    return `Your outstanding MoMo Advance balance is ${formatUGX(
      momoOutstanding
    )}. You have borrowed ${formatUGX(borrowed)}, incurred ${formatUGX(
      fees
    )} in fees, and repaid ${formatUGX(repaid)}.`;
  }

  const matchingLoan = data.loans.find((loan) =>
    normalized.includes(loan.lender_name.toLowerCase())
  );
  const generalTransactions = matchingLoan
    ? data.loanTransactions.filter((transaction) => transaction.loan_id === matchingLoan.id)
    : data.loanTransactions;
  const generalBorrowed = sumAmounts(generalTransactions.filter((transaction) => transaction.kind === "disbursement"));
  const generalCharges = sumAmounts(generalTransactions.filter((transaction) => transaction.kind === "fee" || transaction.kind === "interest"));
  const generalRepaid = sumAmounts(generalTransactions.filter((transaction) => transaction.kind === "repayment"));
  const generalOutstanding = Math.max(generalBorrowed + generalCharges - generalRepaid, 0);
  if (matchingLoan || normalized.includes("loan")) {
    const subject = matchingLoan ? `Your ${matchingLoan.lender_name} loan` : "Your general loans";
    return `${subject} ${matchingLoan ? "has" : "have"} ${formatUGX(generalOutstanding)} outstanding. You have borrowed ${formatUGX(generalBorrowed)}, incurred ${formatUGX(generalCharges)} in fees and interest, and repaid ${formatUGX(generalRepaid)}.`;
  }
  if (normalized.includes("debt") || normalized.includes("owe")) {
    return `You owe ${formatUGX(momoOutstanding + generalOutstanding)} in total: ${formatUGX(generalOutstanding)} across general loans and ${formatUGX(momoOutstanding)} on MoMo Advance.`;
  }

  const savingsBalance = sumAmounts(data.contributions);
  if (normalized.includes("saving")) {
    return `Your current savings balance is ${formatUGX(
      savingsBalance
    )}. Net savings added this month are ${formatUGX(
      Math.max(netSavingsThisMonth, 0)
    )}.`;
  }

  const totalIncome = sumAmounts(
    data.entries.filter((entry) => entry.type === "income")
  );
  const totalExpenses = sumAmounts(
    data.entries.filter((entry) => entry.type === "expense")
  );
  const netBalance =
    totalIncome -
    totalExpenses -
    savingsBalance +
    (borrowed - repaid) +
    (generalBorrowed - generalRepaid);

  if (
    normalized.includes("balance") ||
    normalized.includes("cash") ||
    normalized.includes("available")
  ) {
    return `Your current net balance is ${formatUGX(netBalance)}. This includes income, expenses, savings, and MoMo Advance cash movements.`;
  }

  return `Here is your current snapshot: ${formatUGX(
    outflowsThisMonth
  )} in outflows this month, ${formatUGX(
    savingsBalance
  )} in savings, ${formatUGX(
    momoOutstanding + generalOutstanding
  )} owed across loans, and a ${formatUGX(netBalance)} net balance.`;
}
