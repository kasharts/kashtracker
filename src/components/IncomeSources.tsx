import { createElement } from "react";
import { Plus } from "lucide-react";
import Link from "next/link";
import { getIcon } from "@/lib/icons";
import { formatUGX } from "@/lib/format";
import type { Category } from "@/lib/types";

export function IncomeSources({
  categories,
  earnedThisMonthByKey,
  walletByKey,
}: {
  categories: Category[]; // income-type categories, in sortOrder
  earnedThisMonthByKey: Record<string, number>;
  walletByKey: Record<string, number>;
}) {
  return (
    <div className="flex items-start gap-4 overflow-x-auto pb-1">
      {categories.map((c) => {
        return (
          <div key={c.id} className="flex w-28 shrink-0 flex-col items-center gap-2">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-border"
              style={{ color: c.color }}
            >
              {createElement(getIcon(c.icon), { size: 20, strokeWidth: 2 })}
            </div>
            <div className="text-center">
              <p className="truncate text-xs font-medium text-foreground">
                {c.label}
              </p>
              <p className="truncate text-[11px] font-semibold text-foreground">
                {formatUGX(walletByKey[c.key] ?? 0)}
              </p>
              <p className="text-[10px] leading-tight text-muted">
                Wallet · {formatUGX(earnedThisMonthByKey[c.key] ?? 0)} earned this month
              </p>
            </div>
          </div>
        );
      })}
      <Link
        href="/categories"
        className="flex w-16 flex-col items-center gap-2"
        aria-label="Manage income sources"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-border text-muted transition active:scale-95">
          <Plus size={20} />
        </div>
        <p className="text-center text-xs font-medium text-muted">Add</p>
      </Link>
    </div>
  );
}
