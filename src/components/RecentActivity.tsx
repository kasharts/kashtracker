import Link from "next/link";
import type { Category, Entry } from "@/lib/types";
import { EntryRow } from "@/components/EntryRow";
import { groupLabelForDate } from "@/lib/format";

export function RecentActivity({
  entries,
  categoriesByTypeKey,
}: {
  entries: Entry[];
  categoriesByTypeKey: Record<string, Category>;
}) {
  const sorted = [...entries].sort((a, b) => (a.date < b.date ? 1 : -1));
  const groups = new Map<string, Entry[]>();
  for (const e of sorted) {
    const label = groupLabelForDate(e.date);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push(e);
  }

  return (
    <div className="kash-card rounded-[1.75rem] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">
          Recent activity
        </h2>
        <Link
          href="/history"
          prefetch={false}
          className="text-[11px] font-medium text-white/45"
        >
          View all
        </Link>
      </div>

      {entries.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">
          No entries yet — tap + to add your first one.
        </p>
      ) : (
        <div className="mt-2 divide-y divide-border">
          {[...groups.entries()].map(([label, items]) => (
            <div key={label}>
              <p className="pt-3 text-xs font-medium uppercase tracking-wide text-muted">
                {label}
              </p>
              <div className="divide-y divide-border">
                {items.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    categoriesByTypeKey={categoriesByTypeKey}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
