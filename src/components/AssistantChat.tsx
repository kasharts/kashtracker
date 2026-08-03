"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, ArrowUp, TriangleAlert, PartyPopper, Info, ShieldCheck } from "lucide-react";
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
  warning: { icon: TriangleAlert, className: "border-expense/30 bg-expense/10 text-expense" },
  success: { icon: PartyPopper, className: "border-income/20 bg-income/10 text-income" },
  info: { icon: Info, className: "border-border bg-white/5 text-foreground" },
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
  const [localOnly, setLocalOnly] = useState(true);
  const [lastMode, setLastMode] = useState<"local" | "ai" | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLocalOnly(localStorage.getItem("kash-assistant-local-only") !== "false");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function updateLocalOnly(enabled: boolean) {
    setLocalOnly(enabled);
    localStorage.setItem("kash-assistant-local-only", String(enabled));
  }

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
        body: JSON.stringify({ messages: next, localOnly }),
      });

      if (!res.ok) {
        throw new Error(
          res.status === 401
            ? "Please sign in again."
            : "The assistant couldn't respond. Try again."
        );
      }

      const data = (await res.json()) as { reply: string; mode: "local" | "ai" };
      setLastMode(data.mode);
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
      <header className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink">
          <Sparkles size={17} />
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">
            Financial intelligence
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            AI Assistant
          </h1>
        </div>
      </header>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto">
        <div className="kash-card rounded-2xl border border-border p-3">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={localOnly}
              onChange={(event) => updateLocalOnly(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--gold)]"
            />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <ShieldCheck size={14} /> Local-only assistant
              </span>
              <span className="mt-1 block text-[11px] leading-relaxed text-muted">
                {localOnly
                  ? "Your financial records stay on Kash Tracker's server and are not sent to Anthropic."
                  : "Your question and a financial summary may be sent to Anthropic. Transaction notes are never included."}
              </span>
            </span>
          </label>
        </div>

        {lastMode && (
          <p className="text-center text-[10px] text-white/35">
            Last answer: {lastMode === "local" ? "local processing" : "Anthropic AI"}
          </p>
        )}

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
                    type="button"
                    onClick={() => send(s)}
                    className="kash-card rounded-2xl px-4 py-3 text-left text-sm text-foreground transition active:scale-[0.99]"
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
                  ? "bg-gold text-ink"
                  : "kash-card text-foreground"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="kash-card rounded-2xl px-4 py-2.5 text-sm text-muted">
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
        className="mt-4 flex items-center gap-2 rounded-full bg-white p-1.5 shadow-xl shadow-black/20"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your finances…"
          className="flex-1 bg-transparent px-3 py-2 text-sm text-ink outline-none placeholder:text-black/35"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-gold transition disabled:opacity-50"
        >
          <ArrowUp size={16} strokeWidth={2.5} />
        </button>
      </form>
    </>
  );
}
