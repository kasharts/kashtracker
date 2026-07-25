import type {
  Budget,
  Category,
  Entry,
  MomoAdvanceTransaction,
  SavingsContribution,
  SavingsGoal,
} from "@/lib/types";
import { computeStats } from "@/lib/stats";
import { formatUGX } from "@/lib/format";

export interface Insight {
  id: string;
  tone: "warning" | "success" | "info";
  title: string;
  detail: string;
}

// Pure heuristic pass over already-fetched data — no Supabase calls here, so
// this is safe to run in either a server component or (if ever needed) a
// client component. Kept deliberately simple: no LLM call, just rules over
// the numbers the app already computes elsewhere (budgets, stats, goals).
export function computeInsights({
  entries,
  categories,
  budgets,
  spendByCat,
  goals,
  totalsByGoal,
  contributions = [],
  momoTransactions = [],
  today = new Date(),
}: {
  entries: Entry[];
  categories: Category[];
  budgets: Budget[];
  spendByCat: Record<string, number>;
  goals: SavingsGoal[];
  totalsByGoal: Record<string, number>;
  contributions?: SavingsContribution[];
  momoTransactions?: MomoAdvanceTransaction[];
  today?: Date;
}): Insight[] {
  const insights: Insight[] = [];
  const catLabel = (key: string) =>
    categories.find((c) => c.key === key && c.type === "expense")?.label ?? key;

  for (const b of budgets) {
    const spend = spendByCat[b.cat] ?? 0;
    const pct = b.amount > 0 ? (spend / b.amount) * 100 : 0;
    if (pct >= 100) {
      insights.push({
        id: `budget-over-${b.id}`,
        tone: "warning",
        title: `Over budget on ${catLabel(b.cat)}`,
        detail: `You've spent ${formatUGX(spend)} of your ${formatUGX(b.amount)} budget this month.`,
      });
    } else if (pct >= 80) {
      insights.push({
        id: `budget-near-${b.id}`,
        tone: "info",
        title: `Nearing your ${catLabel(b.cat)} budget`,
        detail: `${Math.round(pct)}% used — ${formatUGX(b.amount - spend)} left this month.`,
      });
    }
  }

  for (const g of goals) {
    const saved = totalsByGoal[g.id] ?? 0;
    const pct = g.targetAmount > 0 ? (saved / g.targetAmount) * 100 : 0;
    if (pct >= 100) {
      insights.push({
        id: `goal-reached-${g.id}`,
        tone: "success",
        title: `Reached "${g.name}"`,
        detail: `You've saved ${formatUGX(saved)} — target hit.`,
      });
    } else if (g.targetDate) {
      const days = Math.ceil(
        (new Date(g.targetDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (days > 0) {
        insights.push({
          id: `goal-pace-${g.id}`,
          tone: "info",
          title: `${days} day${days === 1 ? "" : "s"} left for "${g.name}"`,
          detail: `${formatUGX(g.targetAmount - saved)} to go by ${g.targetDate}.`,
        });
      } else {
        insights.push({
          id: `goal-overdue-${g.id}`,
          tone: "warning",
          title: `"${g.name}" target date has passed`,
          detail: `Still ${formatUGX(g.targetAmount - saved)} short of ${formatUGX(g.targetAmount)}.`,
        });
      }
    }
  }

  const stats = computeStats(entries, today, contributions, momoTransactions);

  if (stats.mom.expenseChangePct !== null && stats.mom.expenseChangePct >= 20) {
    insights.push({
      id: "spend-up",
      tone: "warning",
      title: `Spending is up ${Math.round(stats.mom.expenseChangePct)}% this month`,
      detail: `${formatUGX(stats.mom.expenseThisMonth)} so far vs ${formatUGX(stats.mom.expenseLastMonth)} last month.`,
    });
  }

  if (stats.mom.incomeChangePct !== null && stats.mom.incomeChangePct <= -20) {
    insights.push({
      id: "income-down",
      tone: "warning",
      title: `Income is down ${Math.abs(Math.round(stats.mom.incomeChangePct))}% this month`,
      detail: `${formatUGX(stats.mom.incomeThisMonth)} so far vs ${formatUGX(stats.mom.incomeLastMonth)} last month.`,
    });
  } else if (stats.mom.incomeChangePct !== null && stats.mom.incomeChangePct >= 20) {
    insights.push({
      id: "income-up",
      tone: "success",
      title: `Income is up ${Math.round(stats.mom.incomeChangePct)}% this month`,
      detail: `${formatUGX(stats.mom.incomeThisMonth)} so far vs ${formatUGX(stats.mom.incomeLastMonth)} last month.`,
    });
  }

  const topEntry = Object.entries(stats.expenseByCategoryKey).sort((a, b) => b[1] - a[1])[0];
  if (topEntry) {
    const [key, amount] = topEntry;
    const total = stats.mom.expenseThisMonth;
    const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
    insights.push({
      id: "top-category",
      tone: "info",
      title: `${catLabel(key)} is your top expense this month`,
      detail: `${formatUGX(amount)} spent — ${pct}% of this month's spending.`,
    });
  }

  if (entries.length === 0) {
    insights.push({
      id: "no-entries",
      tone: "info",
      title: "No entries logged yet",
      detail: "Add your first income or expense to get started.",
    });
  } else {
    const latest = entries.reduce((max, e) => (e.date > max ? e.date : max), entries[0].date);
    const daysSince = Math.floor(
      (today.getTime() - new Date(latest).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysSince >= 5) {
      insights.push({
        id: "stale",
        tone: "info",
        title: `Nothing logged in ${daysSince} days`,
        detail: "Add recent entries to keep your stats accurate.",
      });
    }
  }

  const priority: Record<Insight["tone"], number> = { warning: 0, success: 1, info: 2 };
  return insights.sort((a, b) => priority[a.tone] - priority[b.tone]).slice(0, 4);
}
