# Supabase backend deployment

1. Link this project to your Supabase project:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
```

2. Apply all migrations:

```bash
npx supabase db push
```

Production migrations currently run through `20260818000700_storage_buckets.sql`. Migration 007 provisions/configures `extension-media`, `extension-quarantine`, and `extension-packages`.

3. `seed.sql` is optional demo data for local/staging; it is not required in production.

4. Create Supabase Auth users and add approved UUIDs to `public.admin_profiles` with role `admin` or `editor`.

5. Put only the project URL and **publishable** key in the browser production config. Never place a secret/service-role key in frontend files.

6. Deploy both Edge Functions:

```bash
npx supabase functions deploy validate-upload
npx supabase functions deploy download-extension
```

7. Restrict browser origins:

```bash
npx supabase secrets set SITE_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

See `../docs/free-tier-deployment.md` for the complete production procedure.
