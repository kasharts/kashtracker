"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { nextOccurrence } from "@/lib/recurring";
import type { RecurringFrequency } from "@/lib/types";

export interface EntryFormState {
  error?: string;
}

const MAX_RECEIPT_BYTES = 8 * 1024 * 1024; // Supabase free-tier upload cap
const RECEIPT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

// Uploads a receipt file (image or PDF) to the private "receipts" bucket,
// scoped to the user's own folder so storage RLS policies apply. Returns
// the storage path to save on the entry, or null if no file was attached.
async function uploadReceiptIfPresent(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  formData: FormData
): Promise<{ path: string | null; error?: string }> {
  const file = formData.get("receipt");
  if (!(file instanceof File) || file.size === 0) {
    return { path: null };
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    return { path: null, error: "Receipt file is too large (max 8MB)." };
  }
  const ext = RECEIPT_TYPES[file.type];
  if (!ext) {
    return {
      path: null,
      error: "Receipt must be a JPG, PNG, WebP, or PDF file.",
    };
  }

  const path = `${userId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from("receipts")
    .upload(path, file, { contentType: file.type });

  if (error) {
    return { path: null, error: `Couldn't upload receipt: ${error.message}` };
  }

  return { path };
}

export async function addEntry(
  _prev: EntryFormState,
  formData: FormData
): Promise<EntryFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You need to be signed in." };
  }

  const type = String(formData.get("type") ?? "expense");
  const cat = String(formData.get("cat") ?? "other");
  const amountRaw = String(formData.get("amount") ?? "");
  const note = String(formData.get("note") ?? "");
  const tag = String(formData.get("tag") ?? "Personal");
  const date = String(formData.get("date") ?? new Date().toISOString().slice(0, 10));

  const amount = Number(amountRaw);
  if (!amount || amount <= 0) {
    return { error: "Enter an amount greater than 0." };
  }

  const upload = await uploadReceiptIfPresent(supabase, user.id, formData);
  if (upload.error) {
    return { error: upload.error };
  }

  const { error } = await supabase.from("entries").insert({
    user_id: user.id,
    type,
    cat,
    amount: Math.round(amount),
    note,
    tag,
    date,
    receipt_path: upload.path,
  });

  if (error) {
    return { error: error.message };
  }

  const recurring = formData.get("recurring") === "on";
  if (recurring) {
    const frequency = String(formData.get("frequency") ?? "monthly") as RecurringFrequency;
    const { error: recurringError } = await supabase.from("recurring_rules").insert({
      user_id: user.id,
      type,
      cat,
      amount: Math.round(amount),
      note,
      tag,
      frequency,
      // This entry already covers `date`; the rule kicks in from the
      // following occurrence.
      next_run_date: nextOccurrence(date, frequency),
    });
    if (recurringError) {
      return {
        error: `Entry saved, but recurrence could not be created: ${recurringError.message}`,
      };
    }
  }

  revalidatePath("/");
  redirect("/");
}

export async function updateEntry(
  id: string,
  _prev: EntryFormState,
  formData: FormData
): Promise<EntryFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You need to be signed in." };
  }

  const type = String(formData.get("type") ?? "expense");
  const cat = String(formData.get("cat") ?? "other");
  const amountRaw = String(formData.get("amount") ?? "");
  const note = String(formData.get("note") ?? "");
  const tag = String(formData.get("tag") ?? "Personal");
  const date = String(
    formData.get("date") ?? new Date().toISOString().slice(0, 10)
  );

  const amount = Number(amountRaw);
  if (!amount || amount <= 0) {
    return { error: "Enter an amount greater than 0." };
  }

  const upload = await uploadReceiptIfPresent(supabase, user.id, formData);
  if (upload.error) {
    return { error: upload.error };
  }
  const removeReceipt = formData.get("remove_receipt") === "on";

  const update: Record<string, unknown> = {
    type,
    cat,
    amount: Math.round(amount),
    note,
    tag,
    date,
  };

  let oldPathToDelete: string | null = null;
  if (upload.path) {
    update.receipt_path = upload.path;
    const { data: existing } = await supabase
      .from("entries")
      .select("receipt_path")
      .eq("id", id)
      .maybeSingle();
    oldPathToDelete = existing?.receipt_path ?? null;
  } else if (removeReceipt) {
    update.receipt_path = null;
    const { data: existing } = await supabase
      .from("entries")
      .select("receipt_path")
      .eq("id", id)
      .maybeSingle();
    oldPathToDelete = existing?.receipt_path ?? null;
  }

  const { error } = await supabase
    .from("entries")
    .update(update)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  if (oldPathToDelete) {
    // Best-effort cleanup of the replaced/removed file — an orphaned
    // storage object isn't worth failing the save over.
    await supabase.storage.from("receipts").remove([oldPathToDelete]);
  }

  revalidatePath("/");
  revalidatePath("/history");
  redirect("/history");
}

// Soft delete: marks the row as deleted instead of removing it, so it can
// be undone from the toast on the History page. getEntries/getEntry both
// filter out rows with deleted_at set.
export async function deleteEntry(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { error } = await supabase
    .from("entries")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    throw new Error(`Could not delete entry: ${error.message}`);
  }

  revalidatePath("/");
  revalidatePath("/history");
  redirect(`/history?undo=${id}`);
}

export async function restoreEntry(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "You need to be signed in." };

  const { error } = await supabase
    .from("entries")
    .update({ deleted_at: null })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/history");
  return {};
}
