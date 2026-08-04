import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { nextOccurrence } from "@/lib/recurring";
import type { RecurringFrequency } from "@/lib/types";
import { reportServerError } from "@/lib/observability";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_RECEIPT_BYTES = 8 * 1024 * 1024;
const RECEIPT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("The entry form could not be read.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return errorResponse("Please sign in again.", 401);

  const rateLimit = await checkRateLimit(supabase, "entry_write");
  if (rateLimit === "limited") {
    return NextResponse.json(
      { error: "Too many saves. Wait a minute and try again." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }
  if (rateLimit === "unavailable") {
    return errorResponse("Saving is temporarily unavailable. Try again.", 503);
  }

  const type = String(formData.get("type") ?? "");
  const cat = String(formData.get("cat") ?? "").trim();
  const sourceCat = String(formData.get("source_cat") ?? "").trim();
  const amount = Number(formData.get("amount"));
  const note = String(formData.get("note") ?? "").trim();
  const tag = String(formData.get("tag") ?? "Personal");
  const date = String(formData.get("date") ?? "");

  if (type !== "income" && type !== "expense") {
    return errorResponse("Choose income or expense.");
  }
  if (!cat) return errorResponse("Choose a category.");
  if (type === "expense" && !sourceCat) {
    return errorResponse("Choose which income wallet is paying.");
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return errorResponse("Enter an amount greater than 0.");
  }
  if (tag !== "Personal" && tag !== "Business") {
    return errorResponse("Choose Personal or Business.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return errorResponse("Choose a valid date.");
  }

  let receiptPath: string | null = null;
  const file = formData.get("receipt");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_RECEIPT_BYTES) {
      return errorResponse("Receipt file is too large (max 8MB).");
    }
    const extension = RECEIPT_TYPES[file.type];
    if (!extension) {
      return errorResponse("Receipt must be a JPG, PNG, WebP, or PDF file.");
    }

    receiptPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(receiptPath, file, { contentType: file.type });

    if (uploadError) {
      reportServerError("entries.receipt_upload", uploadError);
      return errorResponse("The receipt could not be uploaded. Try again.", 500);
    }
  }

  const roundedAmount = Math.round(amount);
  const { data: entry, error: insertError } = await supabase
    .from("entries")
    .insert({
      user_id: user.id,
      type,
      cat,
      source_cat: type === "expense" ? sourceCat : null,
      amount: roundedAmount,
      note,
      tag,
      date,
      receipt_path: receiptPath,
    })
    .select("id")
    .single();

  if (insertError) {
    reportServerError("entries.create", insertError);
    if (receiptPath) {
      await supabase.storage.from("receipts").remove([receiptPath]);
    }
    if (insertError.code === "P0001") {
      return errorResponse(insertError.message, 409);
    }
    return errorResponse("The entry could not be saved. Please try again.", 500);
  }

  if (formData.get("recurring") === "on") {
    const requestedFrequency = String(formData.get("frequency") ?? "monthly");
    const frequency: RecurringFrequency =
      requestedFrequency === "weekly" ? "weekly" : "monthly";
    const { error: recurringError } = await supabase
      .from("recurring_rules")
      .insert({
        user_id: user.id,
        type,
        cat,
        source_cat: type === "expense" ? sourceCat : null,
        amount: roundedAmount,
        note,
        tag,
        frequency,
        next_run_date: nextOccurrence(date, frequency),
      });

    // The primary entry is already safely stored. A recurrence problem
    // should not trap the user on the form or encourage a duplicate save.
    if (recurringError) {
      reportServerError("entries.recurring_create", recurringError);
    }
  }

  return NextResponse.json({ id: entry.id }, { status: 201 });
}
