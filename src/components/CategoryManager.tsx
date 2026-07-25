"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import {
  addCategory,
  updateCategory,
  deleteCategory,
  type CategoryFormState,
} from "@/lib/actions/categories";
import { getIcon, ICON_OPTIONS, COLOR_OPTIONS } from "@/lib/icons";
import type { Category, EntryType } from "@/lib/types";

const emptyState: CategoryFormState = {};

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-10 flex-1 items-center justify-center rounded-full bg-gold text-sm font-semibold text-ink transition active:scale-[0.98] disabled:opacity-60"
    >
      {pending ? "Saving…" : children}
    </button>
  );
}

function IconPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-7 gap-2">
      {ICON_OPTIONS.map((name) => {
        const Icon = getIcon(name);
        const active = value === name;
        return (
          <button
            key={name}
            type="button"
            onClick={() => onChange(name)}
            aria-label={name}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
              active
                ? "bg-ink text-white"
                : "bg-background text-muted ring-1 ring-border"
            }`}
          >
            <Icon size={16} />
          </button>
        );
      })}
    </div>
  );
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLOR_OPTIONS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          aria-label={c}
          className="flex h-8 w-8 items-center justify-center rounded-full"
          style={{ backgroundColor: c }}
        >
          {value === c && <div className="h-2.5 w-2.5 rounded-full bg-white" />}
        </button>
      ))}
    </div>
  );
}

function AddCategoryForm({ type }: { type: EntryType }) {
  const [icon, setIcon] = useState(ICON_OPTIONS[0]);
  const [color, setColor] = useState(COLOR_OPTIONS[0]);
  const [state, action] = useActionState(addCategory, emptyState);

  return (
    <form
      action={action}
      className="space-y-3 rounded-2xl border border-dashed border-border bg-background p-4"
    >
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="icon" value={icon} />
      <input type="hidden" name="color" value={color} />
      <input
        type="text"
        name="label"
        required
        placeholder={type === "income" ? "e.g. Freelance" : "e.g. Rent"}
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
      />
      <IconPicker value={icon} onChange={setIcon} />
      <ColorPicker value={color} onChange={setColor} />
      {state.error && (
        <p className="text-xs font-medium text-expense">{state.error}</p>
      )}
      <SubmitButton>Add category</SubmitButton>
    </form>
  );
}

function EditCategoryForm({
  category,
  onDone,
}: {
  category: Category;
  onDone: () => void;
}) {
  const [icon, setIcon] = useState(category.icon);
  const [color, setColor] = useState(category.color);
  const updateWithId = updateCategory.bind(null, category.id);
  const [state, action] = useActionState(updateWithId, emptyState);
  const [isDeleting, startDeleteTransition] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  return (
    <form
      action={action}
      className="space-y-3 rounded-2xl border border-border bg-background p-4"
    >
      <input type="hidden" name="icon" value={icon} />
      <input type="hidden" name="color" value={color} />
      <input
        type="text"
        name="label"
        required
        defaultValue={category.label}
        className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-gold"
      />
      <IconPicker value={icon} onChange={setIcon} />
      <ColorPicker value={color} onChange={setColor} />
      {state.error && (
        <p className="text-xs font-medium text-expense">{state.error}</p>
      )}
      {deleteError && (
        <p className="text-xs font-medium text-expense">{deleteError}</p>
      )}
      <div className="flex gap-2">
        <SubmitButton>Save</SubmitButton>
        <button
          type="button"
          onClick={onDone}
          className="flex h-10 items-center justify-center rounded-full bg-surface px-4 text-sm font-medium text-muted ring-1 ring-border"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isDeleting}
          onClick={() => {
            if (!confirm(`Delete "${category.label}"?`)) return;
            setDeleteError(null);
            startDeleteTransition(async () => {
              const res = await deleteCategory(category.id);
              if (res.error) setDeleteError(res.error);
              else onDone();
            });
          }}
          className="flex h-10 w-10 items-center justify-center rounded-full text-expense ring-1 ring-expense/30 disabled:opacity-60"
          aria-label="Delete category"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </form>
  );
}

function CategorySection({
  title,
  type,
  categories,
}: {
  title: string;
  type: EntryType;
  categories: Category[];
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  return (
    <section className="space-y-3 rounded-3xl bg-surface p-5 ring-1 ring-border">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>

      <div className="space-y-2">
        {categories.map((c) => {
          if (editingId === c.id) {
            return (
              <EditCategoryForm
                key={c.id}
                category={c}
                onDone={() => setEditingId(null)}
              />
            );
          }
          const Icon = getIcon(c.icon);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setEditingId(c.id)}
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition active:opacity-70"
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${c.color}1A`, color: c.color }}
              >
                <Icon size={16} />
              </div>
              <span className="flex-1 truncate text-sm text-foreground">
                {c.label}
              </span>
              <Pencil size={14} className="text-muted" />
            </button>
          );
        })}
      </div>

      {adding ? (
        <div className="space-y-2">
          <AddCategoryForm type={type} />
          <button
            type="button"
            onClick={() => setAdding(false)}
            className="flex items-center gap-1 text-xs font-medium text-muted"
          >
            <X size={12} /> Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-border py-2.5 text-sm font-medium text-muted transition active:scale-[0.98]"
        >
          <Plus size={14} />
          Add category
        </button>
      )}
    </section>
  );
}

export function CategoryManager({ categories }: { categories: Category[] }) {
  const income = categories
    .filter((c) => c.type === "income")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const expense = categories
    .filter((c) => c.type === "expense")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-6">
      <CategorySection title="Income sources" type="income" categories={income} />
      <CategorySection title="Expense categories" type="expense" categories={expense} />
    </div>
  );
}
