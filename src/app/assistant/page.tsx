import { getAllEntries, isThisMonth } from "@/lib/data/entries";
import { getCategories } from "@/lib/data/categories";
import { getBudgets } from "@/lib/data/budgets";
import { getSavingsGoals, getSavingsContributions, totalsByGoal } from "@/lib/data/savings";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { computeInsights } from "@/lib/insights";
import { AssistantChat } from "@/components/AssistantChat";
import { BottomNav } from "@/components/BottomNav";

export default async function AssistantPage() {
  const [entries, categories, budgets, goals, contributions, momoTransactions] =
    await Promise.all([
      getAllEntries(),
      getCategories(),
      getBudgets(),
      getSavingsGoals(),
      getSavingsContributions(),
      getMomoAdvanceTransactions(),
    ]);

  const spendByCat: Record<string, number> = {};
  for (const e of entries) {
    if (e.type !== "expense" || !isThisMonth(e.date)) continue;
    spendByCat[e.cat] = (spendByCat[e.cat] ?? 0) + e.amount;
  }

  const insights = computeInsights({
    entries,
    categories,
    budgets,
    spendByCat,
    goals,
    totalsByGoal: totalsByGoal(contributions),
    contributions,
    momoTransactions,
  });

  return (
    <>
      <main className="flex flex-1 flex-col px-5 pb-28 pt-5">
        <AssistantChat insights={insights} />
      </main>

      <BottomNav />
    </>
  );
}
