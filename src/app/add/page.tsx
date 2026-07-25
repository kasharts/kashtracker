import { getCategories } from "@/lib/data/categories";
import { AddEntryForm } from "@/components/AddEntryForm";

export default async function AddEntryPage() {
  const categories = await getCategories();
  return <AddEntryForm categories={categories} />;
}
