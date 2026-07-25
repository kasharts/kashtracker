import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getRecurringRules } from "@/lib/data/recurring";
import { getCategories, categoriesByTypeKey } from "@/lib/data/categories";
import { RecurringManager } from "@/components/RecurringManager";
import { BottomNav } from "@/components/BottomNav";

export default async function RecurringPage() {
  const [rules, categories] = await Promise.all([
    getRecurringRules(),
    getCategories(),
  ]);

  return (
    <>
      <main className="flex-1 space-y-6 px-4 pb-32 pt-6">
        <header className="flex items-center gap-3">
          <Link
            href="/profile"
            aria-label="Back"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-foreground ring-1 ring-border"
          >
            <ArrowLeft size={16} />
          </Link>
          <h1 className="text-lg font-semibold text-foreground">
            Recurring entries
          </h1>
        </header>

        <p className="text-sm text-muted">
          Pause or remove entries that repeat automatically. New entries are
          created the next time you open the app on or after their due date.
        </p>

        <RecurringManager
          rules={rules}
          categoriesByTypeKey={categoriesByTypeKey(categories)}
        />
      </main>

      <BottomNav />
    </>
  );
}
