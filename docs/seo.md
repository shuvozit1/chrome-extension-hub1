# Step 14 — SEO setup

## Production domain

The repository intentionally does **not** guess your production domain. Before deployment, generate the final absolute sitemap and robots file:

```bash
SITE_URL=https://your-domain.com node scripts/generate-seo.mjs
```

If `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are also provided, the generator reads all currently published extension slugs from Supabase. Without them, it falls back to the included seed file.

You may optionally set `siteUrl` in `js/seo-config.js` to the same production origin. If left blank, browser metadata uses `window.location.origin`. Never place Supabase secret/service-role credentials in SEO config.

## Clean extension URLs

Canonical extension routes use:

```text
/extensions/<slug>/
```

`_redirects` supports Netlify and `vercel.json` supports Vercel by rewriting those routes to the existing `extension.html` template. The old `extension.html?id=<slug>` URL remains backward-compatible and changes to the clean path in production.

## Indexing rules

- Home, privacy and valid extension pages are indexable.
- Admin and download-confirmation pages remain `noindex`.
- Search/filter query URLs are not listed in the sitemap. The homepage canonical remains `/`.
- `robots.txt` does not block JS/CSS needed for rendering and does not try to use robots rules as a substitute for `noindex`.

## Structured data

- Home: `Organization` + `WebSite`.
- Extension detail: `SoftwareApplication` + `BreadcrumbList`. Free extensions include `offers.price = 0`.
- Privacy: `WebPage`.

The current database does not store a rating-count/review-count field, so the extension schema deliberately does not claim `aggregateRating`. Add a real rating count before adding rating structured data.

## Validation before launch

1. Run the generator with the real HTTPS domain.
2. Confirm every `/extensions/<slug>/` URL resolves with HTTP 200.
3. Validate extension pages with Google Rich Results Test / Schema Markup Validator.
4. Submit `/sitemap.xml` in Google Search Console.
5. Inspect a few extension URLs in Search Console after deployment.
