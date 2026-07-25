import { getCategories } from "@/lib/data/categories";
import { AddEntryForm } from "@/components/AddEntryForm";

export default async function AddEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const categories = await getCategories();
  return (
    <AddEntryForm
      categories={categories}
      initialType={type === "income" ? "income" : "expense"}
    />
  );
}
