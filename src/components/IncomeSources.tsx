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
  categories: Category[];
  earnedThisMonthByKey: Record<string, number>;
  walletByKey: Record<string, number>;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {categories.map((category, index) => {
        const highlighted = index === 1;
        return (
          <div
            key={category.id}
            className={`min-w-0 rounded-[1.35rem] p-3.5 ${
              highlighted ? "lime-card" : "kash-card"
            }`}
          >
            <div className="flex items-start justify-between">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full ${
                  highlighted ? "bg-ink text-gold" : "bg-white text-ink"
                }`}
              >
                {createElement(getIcon(category.icon), {
                  size: 16,
                  strokeWidth: 2.2,
                })}
              </div>
              <span
                className={`text-[9px] font-medium ${
                  highlighted ? "text-ink/55" : "text-white/35"
                }`}
              >
                Wallet
              </span>
            </div>
            <div className="mt-4">
              <p
                className={`truncate text-[11px] font-medium ${
                  highlighted ? "text-ink/65" : "text-white/55"
                }`}
              >
                {category.label}
              </p>
              <p
                className={`mt-0.5 truncate text-base font-semibold tracking-tight ${
                  highlighted ? "text-ink" : "text-white"
                }`}
              >
                {formatUGX(walletByKey[category.key] ?? 0)}
              </p>
              <p
                className={`mt-2 truncate text-[9px] ${
                  highlighted ? "text-ink/55" : "text-white/35"
                }`}
              >
                {formatUGX(earnedThisMonthByKey[category.key] ?? 0)} earned this
                month
              </p>
            </div>
          </div>
        );
      })}
      <Link
        href="/categories"
        prefetch={false}
        className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-[1.35rem] border border-dashed border-border text-muted transition active:scale-[0.98]"
        aria-label="Manage income sources"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/8">
          <Plus size={16} />
        </div>
        <p className="text-center text-[11px] font-medium">Add wallet</p>
      </Link>
    </div>
  );
}
