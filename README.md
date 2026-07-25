# Kash Tracker

Personal finance tracker — DBB salary + Kash Arts income, expense logging, stats, and an AI assistant. Next.js (App Router) + Supabase + Vercel.

## Status

Supabase project + `entries` table + RLS are live. Auth is wired end to end: `/login` (password sign in/up + magic link), session-refresh middleware that protects every route except `/login` and `/auth/*`, and sign-out. The Home screen now reads live entries for the signed-in user (RLS-scoped) instead of demo data — `src/lib/data/demo.ts` is unused and can be deleted. `/add` lets you log an income or expense entry (server action, inserts into Supabase, redirects home). `/profile` shows the signed-in email, sign-out, and a "reset all data" action.

`/history` has the full entry list with search + type/tag filters, grouped by date. `/stats` shows income by source, spend by category, business vs. personal split, and month-over-month change, all computed in `src/lib/stats.ts`. `/assistant` is a working chat UI wired to `/api/assistant` (needs `ANTHROPIC_API_KEY` set to actually reply). Tapping any entry opens `/entry/[id]` to edit or delete it.

Categories are fully user-defined now (`/categories`, linked from Profile): a `categories` table replaces the old fixed enum, seeded with sensible defaults (DBB Salary, Kash Arts, Food, Transport, etc.) the first time a user needs them. Add/rename/delete your own income sources and expense categories with a custom i