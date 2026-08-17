# Step 11 — Download counter

## What is counted
A download is counted only after the `download-extension` Edge Function has:

1. validated the extension slug and anonymous browser download-client ID,
2. confirmed the extension is published,
3. confirmed a ZIP/CRX package exists in the private `extension-packages` bucket,
4. successfully created a short-lived signed Storage URL.

Page loads, page refreshes, search results, extension-detail views and failed/missing package requests never increment the counter.

## Anti-inflation deduplication
The browser creates a random UUID used only as a download-counter client identifier and stores it in local storage when available. It is **not** an authentication token or secret.

The Edge Function hashes the extension ID + client UUID + a 10-minute server-side time bucket. The database RPC stores only the SHA-256 dedupe key. A duplicate key for the same extension does not increment `download_count` again.

This prevents ordinary refreshes, double-clicks and repeated download requests from the same browser within the short dedupe window from artificially increasing the total. It is lightweight abuse resistance, not a full anti-bot system; Step 15 can add rate limiting/WAF controls if needed.

## Database migration
After Step 9's base migration, run:

`supabase/migrations/20260818000200_download_counter.sql`

It creates:

- `extension_download_events` — private dedupe-event table
- `record_extension_download(uuid, text)` — service-role-only atomic counter RPC

Anonymous/authenticated browser roles receive no direct access to the event table or RPC.

## Edge Function deployment
Redeploy the existing function after applying the migration:

```bash
supabase functions deploy download-extension
```

The function returns `downloadCount` and `counted` with the signed URL. If counter storage fails, a valid package download is still allowed; the error is logged server-side and the browser simply keeps the last known count.

## UI behavior
Download totals are displayed on:

- Featured extension cards
- Latest extension cards
- Search/filter result cards
- Related extension cards
- Extension detail hero
- Extension detail metadata panel

After a successful secure download handoff, all visible instances of that extension's count are updated immediately from the server-returned total.

## Accuracy boundary
A signed URL handoff is the server-verifiable download event. Static HTML/JavaScript cannot reliably prove that a browser finished writing every byte to disk after navigation begins. For this architecture, a successfully prepared and handed-off private package is treated as the legitimate download action.
