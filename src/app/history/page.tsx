import { getAllEntries } from "@/lib/data/entries";
import { getCategories, categoriesByTypeKey } from "@/lib/data/categories";
import { HistoryList } from "@/components/HistoryList";
import { UndoToast } from "@/components/UndoToast";
import { BottomNav } from "@/components/BottomNav";

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ undo?: string }>;
}) {
  const { undo } = await searchParams;
  const [entries, categories] = await Promise.all([
    getAllEntries(),
    getCategories(),
  ]);

  return (
    <>
      <main className="flex-1 space-y-6 px-5 pb-28 pt-5">
        <header>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/35">
            Your money
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
            Operations
          </h1>
        </header>
        <HistoryList
          entries={entries}
          categoriesByTypeKey={categoriesByTypeKey(categories)}
        />
      </main>

      <UndoToast entryId={undo ?? null} />
      <BottomNav />
    </>
  );
}
