# Extension Hub — Final Production Build

A responsive Chrome extension catalog/download site built with HTML5, CSS3 and vanilla JavaScript, backed by Supabase Postgres/Auth/Storage/Edge Functions.

## Included features

- Responsive homepage with featured/latest extensions.
- Live search by name, description, developer and keywords.
- Combined category + search filtering.
- SEO-friendly `/extensions/<slug>/` detail pages.
- Reusable extension cards, gallery, metadata, rating and download count.
- Supabase-backed dynamic catalog.
- Authenticated Admin dashboard with admin/editor roles.
- Add/edit/delete extension workflow.
- Private upload quarantine + server-side file signature/size validation.
- Private ZIP/CRX packages with short-lived signed downloads.
- Server-side rolling download deduplication/counter.
- Clearly separated advertisement placeholders and optional pre-download confirmation.
- Responsive/mobile/accessibility/performance/SEO/security hardening.
- Netlify and Vercel clean-route/security-header configuration.
- Repeatable production and integration verification scripts.

## Project structure

```text
.
├── index.html
├── extension.html
├── admin.html
├── download.html
├── privacy.html
├── 404.html
├── css/
├── js/
├── assets/
├── docs/
├── scripts/
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   ├── functions/
│   └── seed.sql
├── _headers
├── _redirects
├── vercel.json
├── sitemap.xml
├── robots.txt
└── package.json
```

## Database migrations

Production migrations are timestamp-named for Supabase CLI compatibility and are applied by `npx supabase db push`:

1. `supabase/migrations/20260818000100_extension_hub_schema.sql`
2. `supabase/migrations/20260818000200_download_counter.sql`
3. `supabase/migrations/20260818000300_security_hardening.sql`
4. `supabase/migrations/20260818000400_final_integration.sql`
5. `supabase/migrations/20260818000500_default_categories.sql`
6. `supabase/migrations/20260818000600_atomic_download_dedupe.sql`
7. `supabase/migrations/20260818000700_storage_buckets.sql`

Migration 005 creates the eight production categories. Migration 006 makes the rolling download dedupe concurrency-safe. Migration 007 provisions/configures all three Storage buckets. `supabase/seed.sql` is optional demo content for local/staging and is not required for production.

## Verification

Run:

```bash
npm run verify
```

This runs:
- `npm run check` — production/static checks.
- `npm run check:integration` — code/database/function integration contracts.
- `npm run check:search` — executes the real search/filter functions.
- `python tests/browser_integration.py` — optional browser integration harness with mocked remote Supabase backend.

Current final source status: **production check PASS; integration contract checks 47/47 PASS; search/filter unit checks 7/7 PASS; browser integration harness 25/25 PASS**. Pre-deployment warnings are expected while the Supabase public config and SEO domain still contain placeholders.

## Production preparation

After you know the real public domain and Supabase public values, use the production build (recommended):

### macOS/Linux

```bash
SITE_URL=https://your-domain.example \
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co \
SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY \
npm run build
```

### Windows PowerShell

```powershell
$env:SITE_URL="https://your-domain.example"
$env:SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
$env:SUPABASE_PUBLISHABLE_KEY="sb_publishable_YOUR_KEY"
npm run build
```

`npm run build` prepares the browser-safe config/SEO, runs verification, creates a safe `dist/` directory, and checks that internal source/backend files are not publicly deployable. Never provide a Supabase secret/service-role key to this build.

## Backend deployment summary

```bash
npm install supabase --save-dev
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
npx supabase functions deploy validate-upload
npx supabase functions deploy download-extension
npx supabase secrets set SITE_ORIGINS=https://your-domain.example
```

Then create an Auth user in Supabase and add its UUID to `public.admin_profiles` with role `admin`.

## Hosting

Recommended free-tier frontend deployment: **Netlify**.

- Git deploy: keep the source repository in Git; Netlify runs `npm run build` from `netlify.toml` and publishes **`dist/` only**.
- Manual deploy: set real production environment values, run `npm run build` locally, then drag **`dist/` only** into Netlify.
- Do not publish the source root directly; the `dist/` build deliberately excludes backend migrations/functions, docs, scripts, tests and other internal files.

See `docs/free-tier-deployment.md` for complete Supabase + Netlify instructions.

## Security model

- Browser code contains only a Supabase project URL + publishable/anon key.
- Auth identity is checked by Supabase Auth.
- Database authorization is enforced by RLS and `admin_profiles` roles.
- Final Storage buckets cannot be uploaded to directly by browser clients.
- Files first enter a private per-user quarantine path.
- `validate-upload` verifies role, size, extension and magic bytes before finalizing.
- ZIP/CRX packages stay private and are downloaded through short-lived signed URLs.
- Download counter writes are server-only and deduplicated in a rolling 10-minute window.

See `docs/security-hardening.md`.

## Important deployment docs

- `docs/free-tier-deployment.md` — complete Supabase + Netlify deployment.
- `docs/database-setup.md` — database/auth/storage setup.
- `docs/live-verification-checklist.md` — post-deployment end-to-end test checklist.
- `docs/final-verification-report.md` — what was tested/fixed and what still requires real credentials.
- `docs/deployment-checklist.md` — compact launch checklist.
- `docs/security-hardening.md` — security architecture.
- `docs/seo.md` — SEO behavior/configuration.

## Live-test boundary

The source build cannot execute real hosted Supabase Auth/RLS/Storage/Edge Function operations until you supply/connect your own Supabase project and admin account. The project therefore does not claim that remote mutations/downloads have been executed against your account. Use `docs/live-verification-checklist.md` immediately after deployment.
