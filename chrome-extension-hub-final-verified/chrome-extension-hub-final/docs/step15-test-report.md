# Step 15 — Security test report

Date: 2026-08-17

## Automated/static checks completed

- PASS — all frontend JavaScript and SEO generator files pass `node --check`.
- PASS — both Edge Function TypeScript files transpile with the installed TypeScript parser without syntax diagnostics.
- PASS — `vercel.json` parses as valid JSON.
- PASS — browser upload code sends actual file uploads only to `extension-quarantine`.
- PASS — browser code contains no direct `extension_files` INSERT.
- PASS — `validate-upload` requires an authenticated active admin/editor, verifies a current-user quarantine prefix, checks role/size/file extension/magic bytes, moves validated objects to the final bucket, and inserts canonical file metadata server-side.
- PASS — migration 003 revokes authenticated INSERT/UPDATE on `extension_files`.
- PASS — migration 003 creates no browser INSERT/UPDATE policy for final media/package buckets.
- PASS — quarantine INSERT policy is restricted to authenticated manager roles and the current `auth.uid()` folder.
- PASS — extension slug immutability trigger is present.
- PASS — authenticated extension UPDATE grant excludes `slug`, `rating` and `download_count`.
- PASS — public developer SELECT grant excludes developer email.
- PASS — authenticated developer INSERT/UPDATE grants exclude developer email; site settings have no browser DELETE grant.
- PASS — all Supabase JS imports are pinned to exact version `2.112.3` (no floating `@2` / `@^2`).
- PASS — all three Storage buckets are declared in `supabase/config.toml` with MIME/size restrictions.
- PASS — both Edge Functions implement `SITE_ORIGINS` browser-origin allowlisting.
- PASS — Netlify/Vercel security headers include HSTS, CSP, `script-src-attr 'none'`, `nosniff`, frame denial, referrer policy and Permissions Policy.
- PASS — browser-file credential scan found no concrete Supabase secret key/JWT/Postgres credential value.
- PASS — all HTML pages have unique IDs and valid local asset references.
- PASS — CSS files have balanced braces.
- PASS — HTTP smoke test returned 200 for `/`, `index.html`, `extension.html`, `admin.html`, `download.html`, `privacy.html`, `robots.txt` and `sitemap.xml`.
- PASS — migration 003 passed structural/static assertions (balanced dollar-quoted blocks and required security statements).

## Security scenarios checked by code inspection

1. An unauthenticated user cannot obtain manager database writes because RLS policies target `authenticated` users whose `auth.uid()` maps to an active role.
2. An authenticated user without an active `admin_profiles` role cannot pass `can_manage_extensions()` or `current_admin_role()`.
3. An editor cannot save site settings because settings RLS uses the admin-only helper.
4. A browser client cannot upload directly to final media/package buckets after migration 003.
5. A renamed non-image/non-ZIP/non-CRX file is rejected by the Edge Function signature checks.
6. A manager cannot use the normal Data API update path to overwrite download counts, ratings or extension slugs.
7. A package download still requires a published extension, canonical private package path and a short-lived signed URL.

## Tests that require a real Supabase project

The working environment does not contain the user's configured Supabase project, deployed functions, Auth users or Storage objects. Therefore these were **not** executed end-to-end:

- live parsing/application of migration 003 by PostgreSQL;
- live RLS policy tests using anon/editor/admin JWTs;
- live quarantine upload -> Edge validation -> cross-bucket move -> metadata INSERT;
- live malicious/mismatched file rejection against Supabase Storage;
- live CORS checks using the user's production domain;
- live signed package download after the Step 15 migration.

Run the deployment checklist in `docs/database-setup.md` and then verify these live cases before production traffic.

## Important limitation

The upload validator performs file-type/magic-byte validation, not malware reputation scanning. Existing real Storage objects from before Step 15 are not retroactively byte-scanned by the SQL migration and should be re-uploaded through the new quarantine flow or independently audited.
