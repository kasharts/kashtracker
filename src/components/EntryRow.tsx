import Link from "next/link";
import { Paperclip } from "lucide-react";
import type { Category, Entry } from "@/lib/types";
import { categoryMeta } from "@/lib/categories";
import { formatUGX } from "@/lib/format";

export function EntryRow({
  entry,
  categoriesByTypeKey,
}: {
  entry: Entry;
  categoriesByTypeKey: Record<string, Category>;
}) {
  const meta = categoryMeta(entry, categoriesByTypeKey);
  const Icon = meta.icon;
  const isIncome = entry.type === "income";

  return (
    <Link
      href={`/entry/${entry.id}`}
      className="flex items-center gap-3 py-3 transition active:opacity-70"
    >
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${meta.color}1A`, color: meta.color }}
      >
        <Icon size={18} strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {entry.note || meta.label}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5">
          <span className="text-xs text-muted">{meta.label}</span>
          {entry.tag === "Business" && (
            <span className="rounded-full bg-business/15 px-1.5 py-0.5 text-[10px] font-medium text-business">
              Business
            </span>
          )}
          {entry.receiptPath && (
            <Paperclip size={11} className="text-muted" aria-label="Has receipt" />
          )}
        </div>
      </div>

      <p
        className={`shrink-0 text-sm font-semibold ${
          isIncome ? "text-income" : "text-expense"
        }`}
      >
        {isIncome ? "+" : "-"}
        {formatUGX(entry.amount)}
      </p>
    </Link>
  );
}
