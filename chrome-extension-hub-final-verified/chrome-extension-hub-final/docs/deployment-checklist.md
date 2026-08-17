# Production Deployment Checklist

## Supabase backend
- [ ] Node.js 20+ available for npm/npx Supabase CLI.
- [ ] Create Supabase project; keep database/password/secret credentials out of frontend.
- [ ] `npx supabase login` and link the correct project.
- [ ] `npx supabase db push --dry-run` reviewed.
- [ ] `npx supabase db push` applies all **seven** migrations through `20260818000700_storage_buckets.sql`.
- [ ] Migration 007 provisions/configures all three Storage buckets; no separate bucket-provisioning CLI step is required.
- [ ] Do not seed demo extensions unless intentionally using demo data.
- [ ] Create Auth user and active `admin_profiles` row.
- [ ] Deploy `validate-upload` and `download-extension`.
- [ ] Set exact HTTPS `SITE_ORIGINS`.

## Frontend build
- [ ] Set `SITE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`.
- [ ] Run `npm run build`.
- [ ] Production, integration, search and public-surface checks pass.
- [ ] `sitemap.xml`, `robots.txt`, canonical and OG URLs use the real domain.
- [ ] `js/supabase-config.js` contains a publishable key only.
- [ ] Deploy **`dist/` only**, not the source root.

## Netlify
- [ ] Manual: drag `dist/`; or Git: use checked-in `netlify.toml` (`npm run build`, publish `dist`).
- [ ] For Git builds, Build-scope env vars are configured.
- [ ] `/`, `/privacy`, `/admin`, `/extensions/<slug>/`, `/sitemap.xml`, `/robots.txt` work.
- [ ] Security/caching headers are present.
- [ ] If domain changes, update `SITE_URL` + `SITE_ORIGINS`, rebuild and redeploy.

## Live functionality
- [ ] Homepage/catalog reads from Supabase.
- [ ] Search and all eight category filters work.
- [ ] Detail page loads correct dynamic record.
- [ ] Anonymous/ordinary/editor/admin authorization boundaries tested.
- [ ] Disposable extension add/edit/delete tested.
- [ ] Valid image/ZIP or CRX upload tested.
- [ ] Spoofed and oversized uploads rejected server-side.
- [ ] Private signed download works.
- [ ] Missing package fails gracefully without counter increment.
- [ ] Refresh does not increment downloads.
- [ ] Same-browser repeat within 10 minutes is deduplicated, including rapid/concurrent repeats.

## Advertising/privacy
- [ ] Keep placeholders inactive until real ad-network code/privacy disclosures are configured.
- [ ] Never require an ad click for download.
- [ ] Ads remain clearly separated from download/navigation controls.
