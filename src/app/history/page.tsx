import { getEntries } from "@/lib/data/entries";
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
    getEntries(1000),
    getCategories(),
  ]);

  return (
    <>
      <main className="flex-1 space-y-6 px-4 pb-32 pt-6">
        <h1 className="text-lg font-semibold text-foreground">
          Operations
        </h1>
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
