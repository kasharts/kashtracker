# Kash Tracker

Kash Tracker is a private, mobile-first personal finance application for
tracking income, expenses, budgets, savings goals, recurring transactions,
receipts, and MoMo Advance debt. It includes local financial insights and an
optional Anthropic-powered assistant.

## Technology

- Next.js 16 App Router and React 19
- TypeScript and Tailwind CSS 4
- Supabase Authentication, PostgreSQL, Row Level Security, and Storage
- Vitest unit tests and Playwright browser tests
- Vercel deployment configuration

## Features

- Password, account-registration, and magic-link authentication
- User-defined income and expense categories
- Income and expense entry creation, editing, soft deletion, and undo
- Private receipt uploads for images and PDFs
- Monthly budgets and category spending
- Savings goals, deposits, and withdrawals
- Weekly and monthly recurring transactions
- MoMo Advance borrowing, fees, and repayments
- Monthly statistics and business-versus-personal reporting
- Local assistant answers and optional external AI processing
- Complete financial-data reset while keeping the account active

## Prerequisites

- Node.js 22
- npm
- A Supabase project
- Supabase CLI access through `npx supabase`
- An Anthropic API key only if external AI answers are required

## Environment variables

Create `.env.local` in the project root:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anonymous-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Optional. Without this key, the assistant remains local-only.
ANTHROPIC_API_KEY=
```

`NEXT_PUBLIC_SITE_URL` must be the deployed application origin in staging and
production so magic-link callbacks return to the correct environment.

Never place a Supabase service-role key in a browser-exposed variable or commit
any `.env` file.

## Local setup

```bash
npm install
npx playwright install chromium
npm run dev
```

Open `http://localhost:3000`.

## Database setup

All tables, indexes, constraints, Row Level Security policies, storage rules,
database functions, and rate limits are versioned in `supabase/migrations`.

For a new Supabase project:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

Apply migrations before deploying application code. The application calls
database functions introduced by the migrations and will intentionally fail
closed when security-critical functions such as rate limiting are unavailable.

The migrations create:

- `entries`
- `categories`
- `budgets`
- `recurring_rules`
- `savings_goals`
- `savings_contributions`
- `momo_advance_transactions`
- `api_rate_limits`
- Private `receipts` Storage bucket
- Atomic savings, repayment, reset, and rate-limit functions

Every user-owned table is protected with Row Level Security. Receipt paths are
scoped to the authenticated user's folder.

## Supabase authentication configuration

Add these callback URLs to the Supabase project's authentication URL settings:

- Local: `http://localhost:3000/auth/callback`
- Staging: `https://<staging-domain>/auth/callback`
- Production: `https://<production-domain>/auth/callback`

Set the corresponding site URL for each environment.

## Project structure

```text
src/app/                 Pages, API handlers, auth callback, and error boundary
src/components/          Interactive UI components
src/lib/actions/         Authenticated server-side mutations
src/lib/data/            Supabase readers and ledger pagination
src/lib/supabase/        Browser, server, and session clients
src/lib/__tests__/       Unit and API regression tests
supabase/migrations/     Reproducible database and storage schema
tests/e2e/               Playwright browser tests
docs/operations.md       Deployment, backup, and incident runbook
```

The browser uses the Supabase anonymous key and authenticated session. Row Level
Security is the final ownership boundary. Balance-sensitive operations execute
inside PostgreSQL functions with per-user transaction locks to prevent
concurrent overspending.

## Application routes

| Route | Purpose |
| --- | --- |
| `/` | Balance, monthly totals, wallets, and recent activity |
| `/add` | Add income or expense entries and recurring rules |
| `/history` | Search and filter the full entry history |
| `/entry/[id]` | Edit, delete, or restore an entry |
| `/stats` | Monthly financial statistics |
| `/budgets` | Category budget management |
| `/savings` | Savings goals and contributions |
| `/momo-advance` | Borrowing, fees, and repayment tracking |
| `/assistant` | Insights and finance assistant |
| `/categories` | Income and expense category management |
| `/recurring` | Pause and remove recurring rules |
| `/profile` | Profile, sign-out, and complete data reset |

## Assistant privacy

The assistant defaults to local-only processing. In that mode, financial
records are processed on the application server and are not sent to Anthropic.

External processing is opt-in and requires `ANTHROPIC_API_KEY`. When enabled,
the user's chat messages and a bounded financial summary may be sent to
Anthropic. Free-form transaction notes are never included in that summary. The
interface identifies how the most recent answer was processed.

## Security controls

- Supabase Row Level Security on user-owned records
- Private receipt bucket with per-user folder policies
- Authenticated, database-backed API rate limits
- Atomic database validation for savings and repayments
- Receipt type and size validation
- Content Security Policy and restrictive response headers
- Structured error logs that omit financial values and notes
- Automated dependency auditing and Dependabot updates

Current API limits per authenticated user are 20 assistant requests and 60
entry saves per minute.

## Verification

Run the same checks used by CI:

```bash
npm audit --audit-level=high
npm run check:migrations
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

The browser test starts its own development server. Install Chromium once with
`npx playwright install chromium` before running it locally.

## Deployment

Use separate Supabase and Vercel projects for staging and production:

1. Verify a recent backup.
2. Apply migrations to staging.
3. Run the staging smoke checklist in `docs/operations.md`.
4. Apply the same migrations to production.
5. Deploy the matching application commit.
6. Verify authentication, a read, and a reversible write.

The Vercel region is configured in `vercel.json`. See
[`docs/operations.md`](docs/operations.md) for backup, restore-test, deployment,
and incident-response procedures.

## Troubleshooting

### The app redirects to login repeatedly

Confirm the Supabase URL and anonymous key belong to the same project and that
the callback URL is allowed in Supabase Authentication settings.

### Saves or assistant requests return 503

Apply all migrations. Security-critical API routes fail closed if the shared
database rate limiter is unavailable.

### Financial data appears unavailable

The application shows a retry screen instead of displaying false zero balances.
Use the displayed reference to find the structured error in deployment logs.

### Magic links return to localhost

Set `NEXT_PUBLIC_SITE_URL` to the exact staging or production origin and add its
`/auth/callback` URL to Supabase.

### External AI is not used

Set `ANTHROPIC_API_KEY`, restart or redeploy the server, and explicitly disable
local-only mode in the assistant. Without all three conditions, processing
remains local.
