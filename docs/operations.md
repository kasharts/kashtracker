# Operations runbook

## Environment separation

Use separate Supabase and Vercel projects for development, staging, and
production. Never reuse production keys or production customer data in
staging. Configure each environment with its own Supabase URL, anonymous key,
and optional Anthropic key.

Every pull request must pass dependency auditing, migration-order validation,
linting, type checking, unit tests, the Chromium smoke test, and a production
build. Apply pending migrations to staging before promoting the same commit to
production. Test sign-in, entry creation, savings, MoMo repayment, receipt
upload, and complete-data reset in staging.

## Deployment order

1. Take or verify a recent production backup.
2. Apply `supabase/migrations` to staging and run the smoke checklist.
3. Apply the same migrations to production with `npx supabase db push`.
4. Deploy the matching application commit.
5. Verify authentication, one read path, and one reversible write.

Database migrations must be deployed before application code that calls new
database functions. Do not deploy an uncommitted working tree.

## Backups

- Enable Supabase automated backups or point-in-time recovery for production.
- Create an encrypted logical database backup before schema changes using the
  Supabase CLI database dump command.
- Back up the private `receipts` bucket separately; database backups do not
  contain Storage objects.
- Store backups outside the production project with restricted access and a
  documented retention period.
- Perform a quarterly restore drill into a temporary, isolated Supabase
  project. A backup is not considered verified until restoration succeeds.

## Incident response

Structured application errors contain an event reference and operation name
without financial values or notes. Search deployment logs by that reference.
For elevated errors, pause deployments, confirm Supabase health, and test a
read-only request before attempting repair. Never paste production financial
records into tickets or chat systems.
