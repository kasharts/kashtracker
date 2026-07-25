import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleArrowDown,
  CircleArrowUp,
  WalletCards,
} from "lucide-react";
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
  const bars = [42, 68, 53, 82, 38, 73, 49];
  const outflowFactor = expenseThisMonth > incomeThisMonth ? 0.8 : 0.55;

  return (
    <div className="kash-card rounded-[2rem] p-5 text-white">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
            <WalletCards size={18} strokeWidth={2.3} />
          </div>
          <div>
            <p className="text-[11px] text-white/50">Portfolio balance</p>
            <p className="mt-0.5 text-[1.65rem] font-semibold tracking-[-0.04em]">
              {formatUGX(balance)}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-white/8 px-2.5 py-1 text-[10px] font-medium text-white/60">
          This month
        </span>
      </div>

      <div className="mt-5 flex h-20 items-end justify-between gap-2 px-1">
        {bars.map((height, index) => (
          <div key={index} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex h-14 w-full items-end justify-center gap-1">
              <span
                className="w-1.5 rounded-full bg-white/90"
                style={{ height: `${height}%` }}
              />
              <span
                className="w-1.5 rounded-full bg-gold"
                style={{
                  height: `${Math.max(20, Math.round(height * outflowFactor))}%`,
                }}
              />
            </div>
            <span className="text-[9px] font-medium text-white/35">
              {["M", "T", "W", "T", "F", "S", "S"][index]}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <Link
          href="/add?type=expense"
          prefetch={false}
          className="flex h-11 items-center justify-center gap-2 rounded-full bg-gold text-xs font-semibold text-ink transition active:scale-[0.98]"
        >
          <CircleArrowUp size={15} strokeWidth={2.5} />
          Add expense
        </Link>
        <Link
          href="/add?type=income"
          prefetch={false}
          className="flex h-11 items-center justify-center gap-2 rounded-full bg-white text-xs font-semibold text-ink transition active:scale-[0.98]"
        >
          <CircleArrowDown size={15} strokeWidth={2.5} />
          Add income
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/8 pt-4">
        <div>
          <div className="flex items-center gap-1.5 text-income">
            <ArrowDownLeft size={12} strokeWidth={2.5} />
            <span className="text-[10px] font-medium text-white/45">Income</span>
          </div>
          <p className="mt-1 text-sm font-semibold">
            {formatUGX(incomeThisMonth)}
          </p>
        </div>
        <div className="border-l border-white/8 pl-4">
          <div className="flex items-center gap-1.5 text-expense">
            <ArrowUpRight size={12} strokeWidth={2.5} />
            <span className="text-[10px] font-medium text-white/45">
              Outflows
            </span>
          </div>
          <p className="mt-1 text-sm font-semibold">
            {formatUGX(expenseThisMonth)}
          </p>
        </div>
      </div>
    </div>
  );
}
