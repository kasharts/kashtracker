"use client";

import { useRef, useState } from "react";
import { Sparkles, ArrowUp, TriangleAlert, PartyPopper, Info } from "lucide-react";
import type { Insight } from "@/lib/insights";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "How much did I spend this month?",
  "How much has Kash Arts earned so far?",
  "What's my biggest expense category?",
];

const TONE_STYLES: Record<Insight["tone"], { icon: typeof Info; className: string }> = {
  warning: { icon: TriangleAlert, className: "border-expense/30 bg-expense/5 text-expense" },
  success: { icon: PartyPopper, className: "border-income/30 bg-income/5 text-income" },
  info: { icon: Info, className: "border-border bg-background text-foreground" },
};

function InsightCard({ insight }: { insight: Insight }) {
  const { icon: Icon, className } = TONE_STYLES[insight.tone];
  return (
    <div className={`rounded-2xl border p-3 ${className}`}>
      <div className="flex items-start gap-2">
        <Icon size={15} className="mt-0.5 shrink-0" strokeWidth={2.2} />
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight">{insight.title}</p>
          <p className="mt-0.5 text-xs leading-snug opacity-80">{insight.detail}</p>
        </div>
      </div>
    </div>
  );
}

export function AssistantChat({ insights }: { insights: Insight[] }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const next = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(next);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });

      if (!res.ok) {
        throw new Error(
          res.status === 401
            ? "Please sign in again."
            : "The assistant couldn't respond. Try again."
        );
      }

      const data = (await res.json()) as { reply: string };
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
      requestAnimationFrame(() =>
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
      );
    }
  }

  return (
    <>
      <header className="mb-4 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-gold">
          <Sparkles size={16} />
        </div>
        <h1 className="text-lg font-semibold text-foreground">AI Assistant</h1>
      </header>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto">
        {messages.length === 0 && (
          <div className="space-y-4">
            {insights.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Worth a look
                </p>
                <div className="space-y-2">
                  {insights.map((insight) => (
                    <InsightCard key={insight.id} insight={insight} />
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <p className="text-sm text-muted">
                Ask about your income and spending — I can only see your own
                data.
              </p>
              <div className="flex flex-col gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-2xl bg-surface px-4 py-3 text-left text-sm text-foreground ring-1 ring-border"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${
                m.role === "user"
                  ? "bg-ink text-white"
                  : "bg-surface text-foreground ring-1 ring-border"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-surface px-4 py-2.5 text-sm text-muted ring-1 ring-border">
              Thinking…
            </div>
          </div>
        )}

        {error && <p className="text-xs font-medium text-expense">{error}</p>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-4 flex items-center gap-2 rounded-full bg-surface p-1.5 ring-1 ring-border"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your finances…"
          className="flex-1 bg-transparent px-3 py-2 text-sm text-foreground outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-ink transition disabled:opacity-50"
        >
          <ArrowUp size={16} strokeWidth={2.5} />
        </button>
      </form>
    </>
  );
}
