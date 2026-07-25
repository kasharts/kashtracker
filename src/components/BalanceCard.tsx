import { Plus, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { formatUGX } from "@/lib/format";

interface BalanceCardProps {
  balance: number;
  incomeThisMonth: number;
  expenseThisMonth: number;
}

export function BalanceCard({
  balance,
  incomeThisMonth,
  expenseThisMonth,
}: BalanceCardProps) {
  return (
    <div className="rounded-3xl bg-ink p-6 text-white shadow-lg shadow-black/10">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-white/50">Net balance</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">
            {formatUGX(balance)}
          </p>
        </div>
        <Link
          href="/add"
          aria-label="Add entry"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-ink transition active:scale-95"
        >
          <Plus size={20} strokeWidth={2.5} />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white/5 px-4 py-3">
          <div className="flex items-center gap-1.5 text-income">
            <ArrowDownLeft size={14} strokeWidth={2.5} />
            <span className="text-xs font-medium text-white/50">
              Income (this month)
            </span>
          </div>
          <p className="mt-1 text-base font-semibold">
            {formatUGX(incomeThisMonth)}
          </p>
        </div>
        <div className="rounded-2xl bg-white/5 px-4 py-3">
          <div className="flex items-center gap-1.5 text-expense">
            <ArrowUpRight size={14} strokeWidth={2.5} />
            <span className="text-xs font-medium text-white/50">
              Outflows (this month)
            </span>
          </div>
          <p className="mt-1 text-base font-semibold">
            {formatUGX(expenseThisMonth)}
          </p>
        </div>
      </div>
    </div>
  );
}
