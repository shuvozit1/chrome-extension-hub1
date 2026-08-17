# Step 10 — Secure download system

## Architecture

Extension packages stay in the private `extension-packages` Supabase Storage bucket. Public browser code never receives a Supabase secret/service-role key and never gets permanent package URLs.

When a visitor presses **Install / Download**:

1. The browser sends only the extension `slug` to the `download-extension` Supabase Edge Function.
2. The Edge Function uses a server-only Supabase secret to find the extension and its package metadata.
3. It refuses unpublished extensions, missing packages, unexpected buckets, invalid paths, and non-ZIP/CRX package names.
4. It creates a signed Storage URL that expires after **60 seconds** and is configured to trigger a file download.
5. The browser validates that the returned URL belongs to the configured Supabase project, then starts the download.

The signed URL is temporary access to one object. It is not a Storage credential.

## Deploy the Edge Function

From the project root with the Supabase CLI linked to your project:

```bash
supabase functions deploy download-extension
```

`supabase/config.toml` contains:

```toml
[functions.download-extension]
verify_jwt = false
```

The endpoint is public because published extensions are intended for public download. Security comes from the server-side checks: only a published extension's package can be signed, and the private Storage secret stays inside the Edge Function.

## Recommended origin restriction

Set your production site origin(s) as an Edge Function secret. Separate multiple origins with commas:

```bash
supabase secrets set SITE_ORIGINS=https://example.com,https://www.example.com
```

For local testing you can include your development origin:

```bash
supabase secrets set SITE_ORIGINS=http://localhost:8080,http://127.0.0.1:8080
```

If `SITE_ORIGINS` is not set, the function uses permissive CORS so initial setup remains testable. CORS is not treated as the authorization boundary.

## Server secrets

Do not add any secret/service-role value to `js/supabase-config.js` or other browser files. Hosted Supabase Edge Functions receive server environment secrets automatically. The function prefers the current `SUPABASE_SECRET_KEYS` environment value and falls back to the legacy `SUPABASE_SERVICE_ROLE_KEY` when needed.

## Add a real package

The Step 8 admin form can upload a ZIP/CRX package for an extension. With the Step 9 Supabase setup active, the package is stored under a path like:

```text
extension-packages/extensions/<slug>/packages/<unique-id>-extension.zip
```

The public `extension_files` RLS policy does not expose package metadata to anonymous users. The Edge Function reads it server-side.

## Missing-file behavior

The UI reports a clear message instead of navigating to a broken URL when:

- the extension is unpublished or missing;
- no package has been uploaded;
- the package metadata points outside the expected extension folder;
- the stored package type is not ZIP/CRX;
- signed URL generation fails;
- the Edge Function is not deployed/configured;
- the function returns a URL outside the configured Supabase project.

## Not part of Step 10

Download-count increments are intentionally not implemented here. That belongs to Step 11 so counting logic can be added server-side without conflating "button clicked" with a successful download handoff.
