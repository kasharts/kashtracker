import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCategories } from "@/lib/data/categories";
import { CategoryManager } from "@/components/CategoryManager";
import { BottomNav } from "@/components/BottomNav";

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <>
      <main className="flex-1 space-y-6 px-4 pb-32 pt-6">
        <header className="flex items-center gap-3">
          <Link
            href="/profile"
            aria-label="Back"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-foreground ring-1 ring-border"
          >
            <ArrowLeft size={16} />
          </Link>
          <h1 className="text-lg font-semibold text-foreground">
            Categories
          </h1>
        </header>

        <p className="text-sm text-muted">
          Tap a category to rename it, change its icon or color, or delete
          it. Categories in use by an entry can&apos;t be deleted until you move
          those entries.
        </p>

        <CategoryManager categories={categories} />
      </main>

      <BottomNav />
    </>
  );
}
