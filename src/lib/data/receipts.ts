import { createClient } from "@/lib/supabase/server";
import { reportServerError } from "@/lib/observability";

// The "receipts" bucket is private, so viewing a file needs a short-lived
// signed URL rather than a public one.
export async function getReceiptUrl(path: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("receipts")
    .createSignedUrl(path, 60 * 60);

  if (error || !data) {
    reportServerError("receipts.signed_url", error ?? new Error("Missing URL"));
    return null;
  }

  return data.signedUrl;
}
