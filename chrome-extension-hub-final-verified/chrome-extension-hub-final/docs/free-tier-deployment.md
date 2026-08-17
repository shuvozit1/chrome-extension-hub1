# Free-tier production deployment — Supabase + Netlify

This is the recommended production path for Extension Hub:

- **Supabase Free**: Postgres database, Auth, Storage, and Edge Functions.
- **Netlify Free**: static frontend hosting from the generated `dist/` directory.

The browser receives only the Supabase project URL and **publishable** key. Never place a Supabase secret/service-role key, database password, or personal access token in frontend files or Netlify public variables.

## 1. Prerequisites

Install:
- Node.js 20+.
- Git (recommended for continuous deployment).
- A free Supabase account.
- A free Netlify account.

Unzip the project and open a terminal in the project root.

Run the local source checks first:

```bash
npm run verify
```

For the deeper browser-mock integration suite on a machine with Python, Playwright and Chromium installed:

```bash
npm run check:browser
```

## 2. Create a Supabase Free project

In the Supabase Dashboard create a project. Record:
- **Project ref**.
- **Project URL**: `https://<project-ref>.supabase.co`.
- **Publishable key**: `sb_publishable_...`.
- Database password for administration only.

Do **not** copy a secret/service-role key into any browser file.

## 3. Install and link the Supabase CLI

From the project root:

```bash
npm install supabase --save-dev
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
```

The repository already contains `supabase/config.toml`; do not overwrite it with another `supabase init`.

## 4. Apply all production database migrations

Run:

```bash
npx supabase db push
```

The production migrations are:

1. `20260818000100_extension_hub_schema.sql`
2. `20260818000200_download_counter.sql`
3. `20260818000300_security_hardening.sql`
4. `20260818000400_final_integration.sql`
5. `20260818000500_default_categories.sql`
6. `20260818000600_atomic_download_dedupe.sql`
7. `20260818000700_storage_buckets.sql`

Migration 007 provisions/configures the three Storage buckets, so no separate bucket-seeding CLI command is required:

- `extension-media` — public final images, 5 MiB bucket limit.
- `extension-quarantine` — private browser-upload quarantine, 50 MiB bucket limit.
- `extension-packages` — private final ZIP/CRX packages, 50 MiB bucket limit.

The server-side upload validator applies the tighter role limits: 2 MiB icon, 5 MiB screenshot, 50 MiB ZIP/CRX, plus actual byte-signature validation.

### Demo seed data

`supabase/seed.sql` is **not required in production**. It contains demo extensions/developers. The eight real category rows are already created by migration 005.

Use the seed only in local/staging environments if you want sample records.

## 5. Deploy the Edge Functions

Deploy both server-side functions:

```bash
npx supabase functions deploy validate-upload
npx supabase functions deploy download-extension
```

Supabase hosted Edge Functions receive the server-side project environment variables. The frontend never receives the service-role/secret key.

## 6. Restrict browser origins for the Edge Functions

Set the exact production frontend origin. Example:

```bash
npx supabase secrets set SITE_ORIGINS=https://your-site.netlify.app
```

If you use both a Netlify subdomain and a custom domain during migration:

```bash
npx supabase secrets set SITE_ORIGINS=https://extensions.example.com,https://your-site.netlify.app
```

Do not use `*` in production.

## 7. Create the first admin user

In **Supabase Dashboard → Authentication → Users**, create the admin email/password user.

Copy the Auth user's UUID. Then open **SQL Editor** and run:

```sql
insert into public.admin_profiles (user_id, display_name, role, active)
values ('YOUR_AUTH_USER_UUID', 'Site Admin', 'admin', true)
on conflict (user_id) do update
set display_name = excluded.display_name,
    role = excluded.role,
    active = excluded.active,
    updated_at = now();
```

Roles:
- `admin`: catalog management + site settings.
- `editor`: catalog management only; cannot save site settings.

An authenticated user without an active `admin_profiles` row does not receive privileged access.

## 8. Decide the public site URL

You need the final HTTPS origin before the production build because it is used for canonical URLs, Open Graph metadata, `robots.txt`, and `sitemap.xml`.

Examples:
- `https://your-site.netlify.app`
- `https://extensions.example.com`

## 9. Production environment values

The build expects these **public** values:

```text
SITE_URL=https://your-site.netlify.app
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Optional:

```text
SEO_SOURCE=auto
```

SEO modes:
- `auto` (default): query published extension slugs from Supabase; if the database is temporarily unreachable, build static sitemap entries only rather than publishing fake demo URLs.
- `database`: require the Supabase sitemap query to succeed; useful for strict CI after your catalog is live.
- `seed`: explicitly include demo seed slugs; development/staging only.
- `none`: static pages only.

## 10A. Netlify Free — Git deployment (recommended)

Push the **source project** to GitHub/GitLab/Bitbucket, then:

1. Netlify → **Add new project / Import an existing project**.
2. Select the repository.
3. In Netlify environment variables, add:
   - `SITE_URL`
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`
   - optionally `SEO_SOURCE=auto`
4. The included `netlify.toml` already sets:
   - Build command: `npm run build`
   - Publish directory: `dist`
5. Deploy.

`npm run build` performs:
1. browser-safe production config generation;
2. SEO generation;
3. source verification;
4. creation of a clean `dist/` directory;
5. a public-surface check that fails if internal folders or deployment placeholders leak into `dist/`.

Only `dist/` is served publicly. Internal source such as `supabase/`, `docs/`, `scripts/`, `tests/`, `.env.example`, and `README.md` is excluded from the deployed site.

## 10B. Netlify Free — manual deployment

If you do not want Git deployment, build locally first.

### macOS/Linux

```bash
SITE_URL=https://your-site.netlify.app \
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co \
SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY \
npm run build
```

### Windows PowerShell

```powershell
$env:SITE_URL="https://your-site.netlify.app"
$env:SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
$env:SUPABASE_PUBLISHABLE_KEY="sb_publishable_YOUR_KEY"
npm run build
```

Then Netlify → manual deploy → drag **only the generated `dist/` folder** into the deploy area.

Do not drag the source project root for production manual deploys.

## 11. Update `SITE_ORIGINS` after the Netlify URL is known

If Netlify assigned a different URL than expected, set the exact origin:

```bash
npx supabase secrets set SITE_ORIGINS=https://ACTUAL-SITE.netlify.app
```

If the public domain changes, update `SITE_URL`, rebuild/redeploy, and update `SITE_ORIGINS`.

## 12. Optional custom domain

In Netlify Domain management:
1. Add the domain.
2. Complete Netlify's DNS instructions.
3. Wait for HTTPS to become active.
4. Change `SITE_URL` to the custom HTTPS origin.
5. Update Supabase `SITE_ORIGINS`.
6. Redeploy.
7. Verify canonical URLs, `robots.txt`, and `sitemap.xml` use the preferred domain.

## 13. Add your first real extension

Go to:

```text
https://YOUR_SITE/admin
```

Sign in with the authorized Supabase Auth admin account.

Create a real extension with:
- icon;
- screenshots;
- ZIP/CRX package;
- name/slug/version/category/developer;
- descriptions/features/SEO fields.

The listing starts unpublished. Files go to the private quarantine bucket first. The `validate-upload` Edge Function validates the role, file size, path, extension and byte signature, moves accepted files to final storage, writes canonical file metadata, and only then can a new listing be published.

## 14. Run the live end-to-end verification

Use `docs/live-verification-checklist.md` immediately after deployment.

At minimum verify:
- homepage data loads from Supabase;
- search by name, description, developer and keyword;
- all eight category filters and combined search + category;
- `/extensions/<slug>/` detail page;
- anonymous/ordinary users cannot unlock admin;
- authorized admin can add/edit/delete;
- fake/oversized image/package uploads are rejected;
- valid upload moves from quarantine to final storage;
- ZIP/CRX remains private and downloads through a short-lived signed URL;
- successful handoff increments counter once;
- refresh does not increment;
- repeat download from the same browser within the rolling 10-minute window does not increment again.

## 15. Local verification commands

Fast source verification:

```bash
npm run verify
```

Browser integration suite with a mocked backend:

```bash
npm run check:browser
```

Combined deep local verification:

```bash
npm run verify:deep
```

Public deployment artifact check after production values are set:

```bash
npm run build
```

A successful production build ends with a passing `dist/` public-surface check.

## 16. Free-tier capacity notes

As of August 2026, Supabase advertises a Free plan with 500 MB database size, 1 GB file storage, 5 GB egress, 5 GB cached egress and 50,000 monthly active users; inactive Free projects may be paused. Netlify's current Free plan uses monthly credits/hard limits and pauses sites when the Free allowance is exhausted rather than charging overages automatically.

These limits can change. Check both provider dashboards before launch and monitor Storage/egress carefully because ZIP/CRX downloads can consume bandwidth faster than normal static pages.

## 17. Important production boundaries

- The public Supabase publishable key is expected in browser code; it is protected by RLS. A secret/service-role key must never be there.
- File signature validation is not a full antivirus/malware scanner. If third parties will submit extensions, add malware/reputation scanning and a moderation/review workflow before publishing.
- The source package contains test/demo assets. Do not publish demo extension packages as real software.
