"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { restoreEntry } from "@/lib/actions/entries";

// Shown on History right after a delete, driven by the ?undo=<id> query
// param that deleteEntry() redirects to. Strips the param from the URL on
// mount (so a refresh doesn't re-trigger it) but keeps showing itself from
// local state for a few seconds.
export function UndoToast({ entryId }: { entryId: string | null }) {
  const router = useRouter();
  const [visible, setVisible] = useState(Boolean(entryId));
  const [restored, setRestored] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!entryId) return;
    router.replace("/history", { scroll: false });
    const timer = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryId]);

  if (!entryId || !visible || restored) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 mx-auto flex w-full max-w-md justify-center px-4">
      <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink px-4 py-3 text-sm text-white shadow-lg shadow-black/20">
        <span>Entry deleted</span>
        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            startTransition(async () => {
              await restoreEntry(entryId);
              setRestored(true);
              router.refresh();
            });
          }}
          className="font-semibold text-gold disabled:opacity-60"
        >
          {isPending ? "Restoring…" : "Undo"}
        </button>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => setVisible(false)}
          className="text-white/50"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
