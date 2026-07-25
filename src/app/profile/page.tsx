import Link from "next/link";
import {
  User,
  Tag,
  Repeat,
  PiggyBank,
  Target,
  BadgeDollarSign,
  ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/actions/auth";
import { ResetDataButton } from "@/components/ResetDataButton";
import { BottomNav } from "@/components/BottomNav";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <main className="flex-1 space-y-6 px-4 pb-32 pt-6">
        <h1 className="text-lg font-semibold text-foreground">Profile</h1>

        <div className="flex items-center gap-4 rounded-3xl bg-surface p-5 ring-1 ring-border">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-gold">
            <User size={22} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {user?.email ?? "Signed out"}
            </p>
            <p className="text-xs text-muted">Kash Tracker account</p>
          </div>
        </div>

        <Link
          href="/categories"
          className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border transition active:opacity-70"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-foreground">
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
          className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border transition active:opacity-70"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-foreground">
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
          className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border transition active:opacity-70"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-foreground">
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
          className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border transition active:opacity-70"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-foreground">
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
          href="/momo-advance"
          className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border transition active:opacity-70"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-foreground">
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

        <div className="space-y-3 rounded-3xl bg-surface p-5 ring-1 ring-border">
          <h2 className="text-sm font-semibold text-foreground">Data</h2>
          <p className="text-xs text-muted">
            Permanently delete every entry you&apos;ve logged. Your account stays
            active.
          </p>
          <ResetDataButton />
        </div>

        <form action={signOut}>
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center rounded-full bg-ink text-sm font-semibold text-white transition active:scale-[0.98]"
          >
            Sign out
          </button>
        </form>
      </main>

      <BottomNav />
    </>
  );
}
