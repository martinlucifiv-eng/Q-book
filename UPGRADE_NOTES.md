# Q upgrade notes

## Apply the database migration first
`drizzle/migrations/0004_security_bookings_reviews.sql` must be applied before deploying this code
(Lovable Cloud / `drizzle-kit migrate` / Supabase SQL editor). The new UI calls tables and functions it creates.
After applying, regenerate `src/integrations/supabase/types.ts` (it was hand-extended here).

## Not verified in this environment
The sandbox had no network, so `npm install`, `tsc`, `eslint` and `vite build` could NOT be run, and no
browser testing was possible. Files were syntax-checked (esbuild) and import/exports cross-checked only.
Run: `bun install && bunx tsc --noEmit && bun run lint && bun run build` and fix anything it reports.

## Security model
- Provider listings go live only via `approve_provider_application` (admin). Inserts are forced to `pending`.
- Public reads use the `provider_listings` view (no user_id / owner_name).
- Bookings, reviews, favourites: RLS + security-definer functions; clients cannot write bookings directly.
- Double booking prevented by a unique index and (if btree_gist is available) an overlap exclusion constraint.
- The two hard-coded admin e-mails in migrations 0001/0002 are unchanged.
- Demo listings (built-in sample data) have no owner: bookings for them are auto-confirmed and can't be completed
  by a provider, so they can't be reviewed. Replace/remove sample data before launch.
