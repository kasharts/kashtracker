"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  House,
  ChartNoAxesColumnIncreasing,
  Sparkles,
  UserRound,
  ReceiptText,
  Plus,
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

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md px-4">
      <Link
        href="/add"
        prefetch={false}
        aria-label="Quick add income or expense"
        className="pointer-events-auto absolute -top-14 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-gold text-ink shadow-xl shadow-black/35 transition active:scale-90"
      >
        <Plus size={21} strokeWidth={2.7} />
      </Link>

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
              prefetch={false}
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
