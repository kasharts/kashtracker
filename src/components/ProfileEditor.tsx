"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Check, User, PencilLine } from "lucide-react";
import {
  updateProfile,
  type ProfileFormState,
} from "@/lib/actions/auth";

const initialState: ProfileFormState = {};

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Save display name"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-gold transition active:scale-90 disabled:opacity-50"
    >
      {pending ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
      ) : (
        <Check size={17} strokeWidth={2.7} />
      )}
    </button>
  );
}

export function ProfileEditor({
  email,
  displayName,
}: {
  email: string;
  displayName: string;
}) {
  const [state, action] = useActionState(updateProfile, initialState);

  return (
    <form action={action} className="lime-card rounded-[1.75rem] p-5">
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink text-gold">
          <User size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <label
            htmlFor="display-name"
            className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/50"
          >
            <PencilLine size={11} />
            Display name
          </label>
          <div className="flex items-center gap-2">
            <input
              id="display-name"
              name="display_name"
              required
              minLength={2}
              maxLength={50}
              defaultValue={displayName}
              placeholder="Your name"
              className="min-w-0 flex-1 border-b border-ink/20 bg-transparent pb-1 text-base font-semibold text-ink outline-none placeholder:text-ink/35 focus:border-ink"
            />
            <SaveButton />
          </div>
          <p className="mt-1.5 truncate text-[11px] text-ink/55">{email}</p>
        </div>
      </div>
      {state.error && (
        <p className="mt-3 rounded-xl bg-ink/10 px-3 py-2 text-xs font-medium text-[#8b261c]">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="mt-3 rounded-xl bg-ink/10 px-3 py-2 text-xs font-medium text-ink">
          {state.message}
        </p>
      )}
    </form>
  );
}
