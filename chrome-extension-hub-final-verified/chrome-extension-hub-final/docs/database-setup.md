# Supabase database, Auth and Storage setup — final release

For the full hosting workflow, see `docs/free-tier-deployment.md`.

## Browser-safe configuration

The frontend may contain only:

- Supabase project URL.
- Browser-safe `sb_publishable_...` key.

Never place a `sb_secret_...`, service-role key, database password, or Supabase CLI access token in browser code.

## Migration order

Run all seven timestamped migrations with `npx supabase db push` after linking the project:

1. `20260818000100_extension_hub_schema.sql`
2. `20260818000200_download_counter.sql`
3. `20260818000300_security_hardening.sql`
4. `20260818000400_final_integration.sql`
5. `20260818000500_default_categories.sql`
6. `20260818000600_atomic_download_dedupe.sql`
7. `20260818000700_storage_buckets.sql`

Migration 005 creates the eight production categories. Migration 006 replaces the counter RPC with a concurrency-safe atomic rolling 10-minute dedupe implementation. Migration 007 provisions/configures the three Storage buckets.

`supabase/seed.sql` is demo/dev data and is not required for production.

## Storage buckets

`supabase/config.toml` declares:

- `extension-media` — public final images; max 5 MiB.
- `extension-quarantine` — private staging; max 50 MiB.
- `extension-packages` — private final ZIP/CRX; max 50 MiB.

Migration 007 provisions these buckets during `npx supabase db push`; no separate bucket-provisioning CLI step is required for production.

Final buckets do not accept normal browser insert/update after security migration 003. Browser uploads enter quarantine and `validate-upload` finalizes only accepted files.

## Admin users

Create the Auth user in Supabase Dashboard and add its UUID to `public.admin_profiles`:

```sql
insert into public.admin_profiles (user_id, display_name, role, active)
values ('YOUR_AUTH_USER_UUID', 'Site Admin', 'admin', true)
on conflict (user_id) do update
set display_name = excluded.display_name,
    role = excluded.role,
    active = excluded.active;
```

`admin` can manage catalog + settings; `editor` can manage catalog only.

## Edge Functions

```bash
npx supabase functions deploy validate-upload
npx supabase functions deploy download-extension
npx supabase secrets set SITE_ORIGINS=https://your-production-origin.example
```

## Upload security

The final pipeline validates authentication/role, user-bound quarantine path, filename/role compatibility, file signature/magic bytes, CRX header/version, and size caps (2 MiB icon, 5 MiB screenshot, 50 MiB package). Canonical `extension_files` writes are server-only.

## Download security and counter

- Package bucket is private.
- Only published extensions receive signed package URLs.
- Signed URLs are short-lived.
- Counter RPC is service-role-only.
- Page refresh does not mutate downloads.
- Client identifier is hashed server-side.
- Migration 006 atomically deduplicates the same browser + extension inside a rolling 10-minute window, including concurrent requests.

## Legacy uploads

Migrations cannot retroactively verify old bytes. If upgrading an earlier live project, re-upload existing packages/media through the quarantine flow or independently audit them before treating them as validated.
