import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { answerFinancialQuestionLocally } from "@/lib/assistant-fallback";
import { createClient } from "@/lib/supabase/server";
import { getAllEntries } from "@/lib/data/entries";
import {
  externalAssistantEnabled,
  summarizeEntriesForExternal,
} from "@/lib/assistant-privacy";
import { reportServerError } from "@/lib/observability";
import { checkRateLimit } from "@/lib/rate-limit";

// Server-side AI Assistant route. The Anthropic API key never reaches the
// browser — it's read from the server-only ANTHROPIC_API_KEY env var.
// The client sends chat messages; this route fetches the user's own
// entries from Supabase (scoped by RLS to auth.uid()) and passes an
// aggregated summary to Claude as context for each request.

const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 2_000;

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const messages =
    typeof body === "object" && body !== null && "messages" in body
      ? (body as { messages?: unknown }).messages
      : undefined;

  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > MAX_MESSAGES ||
    !messages.every(
      (message) =>
        typeof message === "object" &&
        message !== null &&
        "role" in message &&
        ((message as { role: unknown }).role === "user" ||
          (message as { role: unknown }).role === "assistant") &&
        "content" in message &&
        typeof (message as { content: unknown }).content === "string" &&
        (message as { content: string }).content.trim().length > 0 &&
        (message as { content: string }).content.length <= MAX_MESSAGE_CHARS
    )
  ) {
    return NextResponse.json(
      { error: "Invalid or oversized message history." },
      { status: 400 }
    );
  }

  const safeMessages = messages as {
    role: "user" | "assistant";
    content: string;
  }[];
  const localOnly =
    typeof body === "object" && body !== null && "localOnly" in body
      ? (body as { localOnly?: unknown }).localOnly
      : true;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const rateLimit = await checkRateLimit(supabase, "assistant");
  if (rateLimit === "limited") {
    return NextResponse.json(
      { error: "Too many assistant requests. Try again in a minute." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }
  if (rateLimit === "unavailable") {
    return NextResponse.json(
      { error: "The assistant is temporarily unavailable." },
      { status: 503 }
    );
  }

  const [
    entries,
    { data: categories },
    { data: budgets },
    { data: goals },
    { data: contributions },
    { data: recurring },
    { data: momoAdvance },
    { data: transfers },
    { data: loans },
    { data: loanTransactions },
    { data: bills },
  ] = await Promise.all([
    getAllEntries(),
    supabase.from("categories").select("type, key, label"),
    supabase.from("budgets").select("cat, amount"),
    supabase.from("savings_goals").select("id, name, target_amount, target_date"),
    supabase
      .from("savings_contributions")
      .select("goal_id, amount, date, linked_cat"),
    supabase
      .from("recurring_rules")
      .select("type, cat, amount, frequency, next_run_date, active")
      .eq("active", true),
    supabase
      .from("momo_advance_transactions")
      .select("kind, amount, date, linked_cat")
      .order("date", { ascending: false }),
    supabase
      .from("wallet_transfers")
      .select("from_cat, to_cat, amount, date")
      .order("date", { ascending: false }),
    supabase
      .from("loans")
      .select("id, lender_name, lender_type, due_date"),
    supabase
      .from("loan_transactions")
      .select("loan_id, kind, amount, date, linked_cat")
      .order("date", { ascending: false }),
    supabase
      .from("bills")
      .select("name, amount, due_date, active")
      .eq("active", true),
  ]);

  const catLabel = (key: string) =>
    (categories ?? []).find((c) => c.key === key && c.type === "expense")?.label ?? key;

  const entrySummary = summarizeEntriesForExternal(entries.slice(0, 500));
  const budgetSummary = summarizeBudgets(budgets ?? [], catLabel);
  const savingsSummary = summarizeSavings(goals ?? [], contributions ?? []);
  const recurringSummary = summarizeRecurring(recurring ?? [], catLabel);
  const momoAdvanceSummary = summarizeMomoAdvance(momoAdvance ?? []);
  const lastQuestion =
    [...safeMessages].reverse().find((message) => message.role === "user")
      ?.content ?? "";
  const localReply = answerFinancialQuestionLocally(lastQuestion, {
    entries,
    contributions: contributions ?? [],
    momoTransactions: momoAdvance ?? [],
    transfers: transfers ?? [],
    loans: loans ?? [],
    loanTransactions: loanTransactions ?? [],
    bills: bills ?? [],
    categories: categories ?? [],
  });

  if (!externalAssistantEnabled(localOnly, process.env.ANTHROPIC_API_KEY)) {
    return NextResponse.json({ reply: localReply, mode: "local" });
  }

  try {
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 1024,
      system: `You are Kash's personal finance assistant inside Kash Tracker.
Answer questions about the user's own income and spending using ONLY the
data provided below. Amounts are in UGX. Be concise and concrete — cite
numbers from the data rather than speaking in generalities. If something
looks concerning (over budget, behind on a savings goal, spending spike),
feel free to point it out even if not asked directly.

RECENT ENTRIES (most recent 500):
${entrySummary}

MONTHLY BUDGETS:
${budgetSummary}

SAVINGS GOALS:
${savingsSummary}

ACTIVE RECURRING ENTRIES:
${recurringSummary}

MOMO ADVANCE:
${momoAdvanceSummary}`,
      messages: safeMessages.map((m) => ({ role: m.role, content: m.content })),
    });

    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("\n");

    return NextResponse.json({ reply: text, mode: "ai" });
  } catch (error) {
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? String((error as { status: unknown }).status)
        : "unknown";
    reportServerError("assistant.provider", error, { status });
    return NextResponse.json({ reply: localReply, mode: "local" });
  }
}

function summarizeBudgets(
  budgets: { cat: string; amount: number }[],
  catLabel: (key: string) => string
) {
  if (budgets.length === 0) return "No budgets set.";
  return budgets
    .map((b) => `${catLabel(b.cat)}: UGX ${b.amount} / month`)
    .join("\n");
}

function summarizeSavings(
  goals: { id: string; name: string; target_amount: number; target_date: string | null }[],
  contributions: { goal_id: string; amount: number }[]
) {
  if (goals.length === 0) return "No savings goals set.";
  const totals: Record<string, number> = {};
  for (const c of contributions) {
    totals[c.goal_id] = (totals[c.goal_id] ?? 0) + c.amount;
  }
  return goals
    .map((g) => {
      const saved = totals[g.id] ?? 0;
      const dateStr = g.target_date ? `, target date ${g.target_date}` : "";
      return `${g.name}: UGX ${saved} saved of UGX ${g.target_amount} target${dateStr}`;
    })
    .join("\n");
}

function summarizeRecurring(
  recurring: {
    type: string;
    cat: string;
    amount: number;
    frequency: string;
    next_run_date: string;
  }[],
  catLabel: (key: string) => string
) {
  if (recurring.length === 0) return "No active recurring entries.";
  return recurring
    .map(
      (r) =>
        `${r.type} | ${catLabel(r.cat)} | UGX ${r.amount} | ${r.frequency} | next on ${r.next_run_date}`
    )
    .join("\n");
}

function summarizeMomoAdvance(
  transactions: { kind: string; amount: number; date: string }[]
) {
  let borrowed = 0;
  let repaid = 0;
  let fees = 0;
  for (const transaction of transactions) {
    if (transaction.kind === "advance") borrowed += transaction.amount;
    if (transaction.kind === "repayment") repaid += transaction.amount;
    if (transaction.kind === "fee") fees += transaction.amount;
  }
  const outstanding = Math.max(borrowed + fees - repaid, 0);
  return [
    `Outstanding: UGX ${outstanding}`,
    `Total borrowed: UGX ${borrowed}`,
    `Total repaid: UGX ${repaid}`,
    `Fees: UGX ${fees}`,
  ].join("\n");
}
