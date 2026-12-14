# College of Agriculture and Forestry – University of Mosul · Digital Archive

React + TypeScript + Vite + Tailwind + Supabase (Postgres, Auth, RLS). Public archive, one independent admin dashboard (`/admin`), dynamic pages, and a permanent QR code per record (`/archive/<uuid>`).

## Setup
1. Create a Supabase project. In **Authentication → Providers → Email** disable "Allow new users to sign up" (also set min password length 8).
2. Run `supabase/migrations/001_schema.sql`, `002_rls.sql`, `003_single_admin_guard.sql` in the SQL Editor (in order), or `supabase db push`.
3. `cp .env.example .env` and fill in the values (`SUPABASE_SECRET_KEY` stays on your machine only).
4. `npm install`
5. `npm run bootstrap-admin` – creates the single administrator server-side.
6. `npm run dev` (local) or `npm run build` (production).

## Admin login
The login form accepts the alias `agradmin@2026` (set by `VITE_ADMIN_LOGIN_ALIAS`). Supabase requires a valid e-mail address, so the alias is mapped to `VITE_ADMIN_EMAIL`. Set `ADMIN_INITIAL_PASSWORD` to the initial password before running the bootstrap, then **change it at /admin/account immediately**. The password is never stored in the source code.

## Deployment (Vercel or Cloudflare Pages)
Connect the GitHub repo. Build command `npm run build`, output `dist`. Add only the `VITE_*` variables. **Never** add `SUPABASE_SECRET_KEY` to the hosting provider. `vercel.json` and `public/_redirects` provide SPA routing so refreshes on `/archive/<id>` work.

## Security model
- All authorization is enforced by Postgres RLS via `is_admin()`; the browser only holds the publishable key.
- `admin_users` has a singleton constraint, and a trigger on `auth.users` blocks creating a second user.
- Activity logs are written only by SECURITY DEFINER triggers.
- Page content is rendered as plain React text (no HTML injection).
- Sessions expire after 30 min idle (client) and JWTs after 1 h (`supabase/config.toml`).

## Status / honesty note
The code was written but **has not been built or run against a live Supabase project** in the authoring environment (no network). Run `npm install && npm run build` and walk through the checklist in the project brief before relying on it.
