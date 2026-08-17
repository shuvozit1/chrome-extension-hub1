# Step 14 SEO Test Report

Date: 2026-08-17

## Automated checks

- JavaScript syntax: PASS (`js/*.js`)
- SEO generator syntax: PASS (`scripts/generate-seo.mjs`)
- Static JSON-LD parsing: PASS
- Duplicate HTML IDs: PASS
- Page title + meta description coverage: PASS (all five HTML pages)
- Canonical tags: PASS (indexable public pages)
- Open Graph metadata: PASS (indexable public pages)
- Twitter/X card metadata: PASS (indexable public pages)
- Admin `noindex`: PASS
- Download confirmation `noindex`: PASS
- `sitemap.xml` XML parsing: PASS
- Sitemap URL count: PASS (14 total: home + privacy + 12 seeded extensions)
- Sitemap excludes admin, download-confirmation and query-string URLs: PASS
- Netlify clean extension rewrite: PASS
- Vercel clean extension rewrite: PASS
- Browser-side secret-literal scan: PASS
- Social preview image: PASS (1200 × 630 PNG)

## SEO behavior

- Extension cards use clean `/extensions/<slug>/` URLs in production.
- Legacy `extension.html?id=<slug>` requests remain supported and switch to the clean path in production.
- Extension canonical/OG URLs are built from the clean route.
- Invalid or unavailable extension slugs are changed to `noindex,follow` after the application determines that no published extension exists.
- Search/filter query states are intentionally not included in the sitemap and keep the homepage canonical.
- Admin and pre-download confirmation pages remain excluded from indexing.

## Production requirement

The included `sitemap.xml` and `robots.txt` use the reserved sample origin `https://extension-hub.example`. Generate final files immediately before deployment:

```bash
SITE_URL=https://your-domain.com node scripts/generate-seo.mjs
```

For a database-current sitemap, also provide `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the generator.
