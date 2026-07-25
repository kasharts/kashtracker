"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  House,
  ChartNoAxesColumnIncreasing,
  Sparkles,
  UserRound,
  ReceiptText,
  Plus,
  X,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";

const TABS = [
  { href: "/", label: "Home", icon: House },
  { href: "/history", label: "Activity", icon: ReceiptText },
  { href: "/assistant", label: "AI Assistant", icon: Sparkles },
  { href: "/stats", label: "Stats", icon: ChartNoAxesColumnIncreasing },
  { href: "/profile", label: "Profile", icon: UserRound },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const [quickOpen, setQuickOpen] = useState(false);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md px-4"
    >
      {quickOpen && (
        <div className="pointer-events-auto absolute bottom-[8.25rem] right-5 flex flex-col items-end gap-2">
          <Link
            href="/add?type=income"
            onClick={() => setQuickOpen(false)}
            className="flex h-11 items-center gap-2 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-xs font-semibold text-ink shadow-xl shadow-black/30"
          >
            Add income
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold">
              <ArrowDownLeft size={15} strokeWidth={2.5} />
            </span>
          </Link>
          <Link
            href="/add?type=expense"
            onClick={() => setQuickOpen(false)}
            className="flex h-11 items-center gap-2 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-xs font-semibold text-ink shadow-xl shadow-black/30"
          >
            Add expense
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-expense text-ink">
              <ArrowUpRight size={15} strokeWidth={2.5} />
            </span>
          </Link>
        </div>
      )}

      <button
        type="button"
        onClick={() => setQuickOpen((open) => !open)}
        aria-label={quickOpen ? "Close quick add" : "Quick add"}
        aria-expanded={quickOpen}
        className="pointer-events-auto absolute -top-14 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-gold text-ink shadow-xl shadow-black/35 transition active:scale-90"
      >
        {quickOpen ? (
          <X size={19} strokeWidth={2.7} />
        ) : (
          <Plus size={21} strokeWidth={2.7} />
        )}
      </button>

      <nav
        className="pointer-events-auto flex h-16 items-center justify-around rounded-[1.75rem] bg-[#f5f6f1] p-1.5 shadow-2xl shadow-black/40 ring-1 ring-black/5"
      >
        {TABS.map((tab, index) => {
          const active =
            pathname === tab.href ||
            (tab.href !== "/" && pathname.startsWith(`${tab.href}/`));
          const Icon = tab.icon;
          const featured = index === 2;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-label={tab.label}
              className={`flex items-center justify-center rounded-full transition active:scale-90 ${
                featured
                  ? "h-12 w-12 bg-ink text-white shadow-lg"
                  : `h-11 w-11 ${
                      active ? "bg-[#dfe2d9] text-ink" : "text-[#9ca198]"
                    }`
              }`}
            >
              <Icon
                size={featured ? 19 : 18}
                strokeWidth={active || featured ? 2.6 : 2}
                className={featured && active ? "text-gold" : ""}
              />
              <span className="sr-only">{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
