import Link from "next/link";
import {
  Tag,
  Repeat,
  PiggyBank,
  Target,
  BadgeDollarSign,
  ArrowRightLeft,
  HandCoins,
  ChartNoAxesCombined,
  CalendarDays,
  ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/actions/auth";
import { ResetDataButton } from "@/components/ResetDataButton";
import { BottomNav } from "@/components/BottomNav";
import { ProfileEditor } from "@/components/ProfileEditor";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const displayName =
    typeof user?.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : user?.email?.split("@")[0] ?? "";

  return (
    <>
      <main className="flex-1 space-y-5 px-5 pb-28 pt-5">
        <header>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/35">
            Account
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
            Profile
          </h1>
        </header>

        <ProfileEditor
          email={user?.email ?? "Signed out"}
          displayName={displayName}
        />

        <Link
          href="/categories"
          prefetch={false}
          className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
            <Tag size={18} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">
              Categories
            </p>
            <p className="text-xs text-muted">
              Add, rename, or remove income and expense categories
            </p>
          </div>
          <ChevronRight size={16} className="text-muted" />
        </Link>

        <Link
          href="/recurring"
          prefetch={false}
          className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
            <Repeat size={18} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">
              Recurring entries
            </p>
            <p className="text-xs text-muted">
              Pause or remove entries that repeat automatically
            </p>
          </div>
          <ChevronRight size={16} className="text-muted" />
        </Link>

        <Link
          href="/budgets"
          prefetch={false}
          className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
            <PiggyBank size={18} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">Budgets</p>
            <p className="text-xs text-muted">
              Set monthly spending limits per category
            </p>
          </div>
          <ChevronRight size={16} className="text-muted" />
        </Link>

        <Link
          href="/savings"
          prefetch={false}
          className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
            <Target size={18} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">Savings goals</p>
            <p className="text-xs text-muted">
              Track progress toward things you&apos;re saving up for
            </p>
          </div>
          <ChevronRight size={16} className="text-muted" />
        </Link>

        <Link
          href="/transfers"
          prefetch={false}
          className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
            <ArrowRightLeft size={18} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">Wallet transfers</p>
            <p className="text-xs text-muted">Move money between income wallets</p>
          </div>
          <ChevronRight size={16} className="text-muted" />
        </Link>

        <Link
          href="/bills"
          prefetch={false}
          className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"><CalendarDays size={18} /></div>
          <div className="flex-1"><p className="text-sm font-semibold text-foreground">Bills calendar</p><p className="text-xs text-muted">Track due, paid, skipped, and overdue bills</p></div>
          <ChevronRight size={16} className="text-muted" />
        </Link>

        <Link
          href="/forecast"
          prefetch={false}
          className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"><ChartNoAxesCombined size={18} /></div>
          <div className="flex-1"><p className="text-sm font-semibold text-foreground">Cash-flow forecast</p><p className="text-xs text-muted">Look 30, 60, or 90 days ahead</p></div>
          <ChevronRight size={16} className="text-muted" />
        </Link>

        <Link
          href="/loans"
          prefetch={false}
          className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"><HandCoins size={18} /></div>
          <div className="flex-1"><p className="text-sm font-semibold text-foreground">Loans</p><p className="text-xs text-muted">Track Fido and every other lender</p></div>
          <ChevronRight size={16} className="text-muted" />
        </Link>

        <Link
          href="/momo-advance"
          prefetch={false}
          className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
            <BadgeDollarSign size={18} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">
              MoMo Advance
            </p>
            <p className="text-xs text-muted">
              Track loans and automatic Kash Arts repayments
            </p>
          </div>
          <ChevronRight size={16} className="text-muted" />
        </Link>

        <div className="kash-card space-y-3 rounded-[1.5rem] p-5">
          <h2 className="text-sm font-semibold text-foreground">Data</h2>
          <p className="text-xs text-muted">
            Permanently delete all financial records and receipts. Your account
            stays active.
          </p>
          <ResetDataButton />
        </div>

        <form action={signOut}>
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center rounded-full bg-white text-sm font-semibold text-ink transition active:scale-[0.98]"
          >
            Sign out
          </button>
        </form>
      </main>

      <BottomNav />
    </>
  );
}
