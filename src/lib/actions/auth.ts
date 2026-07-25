"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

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
