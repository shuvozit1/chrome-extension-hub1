# Live production verification checklist

Run this only after Supabase and Netlify are deployed with the real project/domain.

## Public site
- [ ] `/` returns 200 over HTTPS with no browser console errors.
- [ ] Categories and featured/latest records load from Supabase.
- [ ] Browser network/code exposes only the publishable key, never a secret/service-role key.
- [ ] Search by exact name, description term, developer, and keyword.
- [ ] Nonsense query shows no-results state.
- [ ] All eight categories work and compose with search.
- [ ] Query/category URL state restores on reload.

## Extension details
- [ ] `/extensions/<slug>/` loads correct data.
- [ ] Invalid slug shows unavailable/not-found behavior and is noindex.
- [ ] Gallery, keyboard interaction, metadata and download total work.
- [ ] Merely loading/refreshing detail page does not increment downloads.

## Authentication and authorization
Test anonymous, ordinary authenticated user, editor, and admin where possible.
- [ ] Anonymous cannot unlock privileged admin UI.
- [ ] Wrong password rejected.
- [ ] Ordinary authenticated user without active profile cannot manage catalog/settings.
- [ ] Editor can manage catalog but not site settings.
- [ ] Admin can manage catalog and site settings.
- [ ] Logout clears privileged state.

## Add/upload
Create a disposable unique-slug extension.
- [ ] Required client validation works.
- [ ] Valid PNG/JPEG/WEBP icon and screenshot upload.
- [ ] Valid ZIP or CRX package upload.
- [ ] Listing remains unpublished until required files finalize.
- [ ] Successful finalization publishes it.
- [ ] Final media is in `extension-media`; final package is private in `extension-packages`.

## Upload rejection
- [ ] Text renamed `.png` rejected by server signature check.
- [ ] Text renamed `.zip` rejected by signature check.
- [ ] Icon >2 MiB rejected.
- [ ] Screenshot >5 MiB rejected.
- [ ] Package >50 MiB rejected.
- [ ] Unauthorized user cannot finalize quarantine upload.
- [ ] Browser cannot write directly to final media/package buckets.

## Edit/delete
- [ ] Edit content/version/features/SEO saves correctly.
- [ ] Slug cannot be changed in place.
- [ ] Empty replacement file inputs retain existing files.
- [ ] Valid replacement files finalize before canonical metadata is changed.
- [ ] Delete removes listing and its final storage objects.

## Secure download/counter
Record total first.
- [ ] Confirmation flow appears; no ad interaction required.
- [ ] Published extension gets a short-lived signed HTTPS package URL.
- [ ] Package downloads successfully while final bucket remains private.
- [ ] Missing package gives friendly error and no counter increment.
- [ ] One legitimate signed-download handoff increments by one.
- [ ] Refresh alone does not change total.
- [ ] Same browser repeat within 10 minutes does not increment again.
- [ ] Two rapid/concurrent same-browser requests do not double-count.
- [ ] A new legitimate handoff after the rolling window can increment.

## Production surface/SEO/security
- [ ] Public deployment contains no `/supabase/`, `/docs/`, `/scripts/`, `/tests/`, `.env`, package metadata or README.
- [ ] 360/390px mobile has no horizontal scrolling.
- [ ] Keyboard focus/skip links work and reduced-motion is respected.
- [ ] `sitemap.xml`, `robots.txt`, canonical and OG URLs use production domain.
- [ ] `/admin` and `/download` are noindex.
- [ ] CSP, HSTS, `nosniff`, frame denial and Referrer-Policy headers are present.
- [ ] 404 page works.
