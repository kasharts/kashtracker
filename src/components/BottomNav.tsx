"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BarChart3, Sparkles, User, Plus } from "lucide-react";

const TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/assistant", label: "AI Assistant", icon: Sparkles },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md">
      <nav
        className="flex items-center gap-1 bg-ink px-3 pt-2 shadow-lg shadow-black/20"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-label={tab.label}
              className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium transition ${
                active ? "bg-white text-ink" : "text-white/60"
              }`}
            >
              <Icon size={18} strokeWidth={2.2} />
              {active && <span>{tab.label}</span>}
            </Link>
          );
        })}
        <Link
          href="/add"
          aria-label="Add entry"
          className="ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold text-ink transition active:scale-95"
        >
          <Plus size={20} strokeWidth={2.5} />
        </Link>
      </nav>
    </div>
  );
}
