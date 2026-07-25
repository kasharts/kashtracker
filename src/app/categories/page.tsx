import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCategories } from "@/lib/data/categories";
import { CategoryManager } from "@/components/CategoryManager";
import { BottomNav } from "@/components/BottomNav";

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <>
      <main className="flex-1 space-y-6 px-5 pb-28 pt-5">
        <header className="flex items-center gap-3">
          <Link
            href="/profile"
            aria-label="Back"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"
          >
            <ArrowLeft size={16} />
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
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
