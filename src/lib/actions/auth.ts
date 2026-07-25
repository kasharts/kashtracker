"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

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

// Deletes every entry belonging to the signed-in user. RLS ensures this
// can never touch another user's rows even if called with a bad id.
export async function resetAllData() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  await supabase.from("entries").delete().eq("user_id", user.id);
  revalidatePath("/");
}
