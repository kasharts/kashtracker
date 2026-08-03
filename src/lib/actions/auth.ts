"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { reportServerError } from "@/lib/observability";

export interface ProfileFormState {
  error?: string;
  message?: string;
}

export async function updateProfile(
  _previousState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const displayName = String(formData.get("display_name") ?? "").trim();

  if (displayName.length < 2 || displayName.length > 50) {
    return { error: "Display name must be between 2 and 50 characters." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { error } = await supabase.auth.updateUser({
    data: { display_name: displayName },
  });

  if (error) {
    return { error: "Your display name could not be updated. Please try again." };
  }

  revalidatePath("/", "layout");
  return { message: "Profile updated." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// Deletes all financial records in one database transaction, then removes
// receipt objects from the signed-in user's private storage folder.
export async function resetAllData() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { error } = await supabase.rpc("reset_financial_data");
  if (error) {
    throw new Error(`Could not reset your data: ${error.message}`);
  }

  // Files are deliberately deleted through the Storage API rather than by
  // modifying storage.objects directly. Fetch from offset zero each time
  // because removing a batch shifts the remaining objects forward.
  while (true) {
    const { data: files, error: listError } = await supabase.storage
      .from("receipts")
      .list(user.id, { limit: 100, offset: 0 });

    if (listError) {
      reportServerError("reset.receipts_list", listError);
      break;
    }
    if (!files || files.length === 0) break;

    const paths = files.map((file) => `${user.id}/${file.name}`);
    const { error: removeError } = await supabase.storage
      .from("receipts")
      .remove(paths);
    if (removeError) {
      reportServerError("reset.receipts_remove", removeError);
      break;
    }
  }

  revalidatePath("/", "layout");
}
