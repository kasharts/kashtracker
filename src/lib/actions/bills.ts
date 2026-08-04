"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { BillFrequency, EntryTag } from "@/lib/types";

export interface BillFormState { error?: string; message?: string }
const frequencies = new Set<BillFrequency>(["once", "weekly", "monthly", "yearly"]);

function revalidateBillPaths() {
  revalidatePath("/"); revalidatePath("/bills"); revalidatePath("/forecast");
  revalidatePath("/history"); revalidatePath("/stats");
}

function billValues(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const amount = Math.round(Number(String(formData.get("amount") ?? "")));
  const frequency = String(formData.get("frequency") ?? "once") as BillFrequency;
  const dueDate = String(formData.get("due_date") ?? "");
  const reminderDays = Math.round(Number(String(formData.get("reminder_days") ?? "3")));
  const tag: EntryTag = formData.get("tag") === "Business" ? "Business" : "Personal";
  return { name, amount, frequency, dueDate, reminderDays, tag,
    cat: String(formData.get("cat") ?? "").trim(),
    source_cat: String(formData.get("source_cat") ?? "").trim(),
    note: String(formData.get("note") ?? "").trim() };
}

function validate(values: ReturnType<typeof billValues>): string | null {
  if (!values.name) return "Enter the bill name.";
  if (!Number.isFinite(values.amount) || values.amount <= 0) return "Enter an amount greater than 0.";
  if (!frequencies.has(values.frequency)) return "Choose a valid frequency.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.dueDate)) return "Choose a valid due date.";
  if (!values.cat) return "Choose an expense category.";
  if (!values.source_cat) return "Choose the wallet paying this bill.";
  if (!Number.isFinite(values.reminderDays) || values.reminderDays < 0 || values.reminderDays > 30) return "Reminder days must be between 0 and 30.";
  return null;
}

export async function createBill(_previous: BillFormState, formData: FormData): Promise<BillFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };
  const values = billValues(formData); const errorMessage = validate(values);
  if (errorMessage) return { error: errorMessage };
  const { error } = await supabase.from("bills").insert({ user_id: user.id, ...values,
    anchor_day: Number(values.dueDate.slice(8, 10)), active: true });
  if (error) return { error: error.message };
  revalidateBillPaths(); return { message: `${values.name} added to your bill calendar.` };
}

export async function updateBill(id: string, _previous: BillFormState, formData: FormData): Promise<BillFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };
  const values = billValues(formData); const errorMessage = validate(values);
  if (errorMessage) return { error: errorMessage };
  const { error } = await supabase.from("bills").update({ ...values,
    anchor_day: Number(values.dueDate.slice(8, 10)) }).eq("id", id).eq("user_id", user.id);
  if (error) return { error: error.message };
  revalidateBillPaths(); return { message: "Bill updated." };
}

export async function setBillActive(id: string, active: boolean): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { error } = await supabase.from("bills").update({ active }).eq("id", id).eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateBillPaths();
}

export async function payBill(id: string, _previous: BillFormState, formData: FormData): Promise<BillFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };
  const { error } = await supabase.rpc("pay_bill_atomic", { p_bill_id: id,
    p_action_date: String(formData.get("action_date") ?? "") });
  if (error) return { error: error.message };
  revalidateBillPaths(); return { message: "Bill paid and expense recorded." };
}

export async function skipBill(id: string, _previous: BillFormState, formData: FormData): Promise<BillFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };
  const { error } = await supabase.rpc("skip_bill_atomic", { p_bill_id: id,
    p_action_date: String(formData.get("action_date") ?? "") });
  if (error) return { error: error.message };
  revalidateBillPaths(); return { message: "This bill occurrence was skipped." };
}
