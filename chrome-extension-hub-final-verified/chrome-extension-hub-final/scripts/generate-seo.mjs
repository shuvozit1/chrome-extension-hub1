import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cleanBase = (value) => String(value || '').trim().replace(/\/+$/, '');
const siteUrl = cleanBase(process.env.SITE_URL);
if (!/^https:\/\//i.test(siteUrl)) {
  console.error('SITE_URL is required and must be an absolute HTTPS origin, e.g. https://extensions.example.com');
  process.exit(1);
}

const escapeXml = (value) => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const seoSource = String(process.env.SEO_SOURCE || 'auto').trim().toLowerCase();
if (!['auto','database','seed','none'].includes(seoSource)) {
  console.error('SEO_SOURCE must be one of: auto, database, seed, none');
  process.exit(1);
}

let extensions = [];
const hasDatabaseConfig = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY);
const shouldQueryDatabase = seoSource === 'database' || (seoSource === 'auto' && hasDatabaseConfig);

if (shouldQueryDatabase) {
  if (!hasDatabaseConfig) {
    console.error('SEO_SOURCE=database requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.');
    process.exit(1);
  }
  try {
    const endpoint = `${cleanBase(process.env.SUPABASE_URL)}/rest/v1/extensions?select=slug,updated_at&published=eq.true&order=updated_at.desc`;
    const response = await fetch(endpoint, {
      headers: {
        apikey: process.env.SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${process.env.SUPABASE_PUBLISHABLE_KEY}`
      },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
    extensions = await response.json();
    console.log(`SEO source: database (${extensions.length} published extensions)`);
  } catch (error) {
    if (seoSource === 'database') throw error;
    console.warn(`WARN: Supabase sitemap query unavailable; generating static pages only. ${error?.message || error}`);
    extensions = [];
  }
} else if (seoSource === 'seed') {
  const seed = await fs.readFile(path.join(root, 'supabase/seed.sql'), 'utf8');
  const re = /insert into public\.extensions[\s\S]*?select\s+'([a-z0-9-]+)'[\s\S]*?,true,'(\d{4}-\d{2}-\d{2})T[^']*'::timestamptz[\s\S]*?on conflict \(slug\)/gi;
  let match;
  while ((match = re.exec(seed))) extensions.push({ slug: match[1], updated_at: match[2] });
  console.log(`SEO source: demo seed (${extensions.length} extensions)`);
} else {
  console.log('SEO source: static pages only');
}

const unique = [...new Map(extensions.map((item) => [item.slug, item])).values()];
const today = new Date().toISOString().slice(0,10);
const urls = [
  { loc: `${siteUrl}/`, lastmod: today },
  { loc: `${siteUrl}/privacy/`, lastmod: today },
  ...unique.map((item) => ({ loc: `${siteUrl}/extensions/${encodeURIComponent(item.slug)}/`, lastmod: String(item.updated_at || '').slice(0,10) || undefined }))
];
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(({loc,lastmod}) => `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ''}\n  </url>`).join('\n')}\n</urlset>\n`;
await fs.writeFile(path.join(root, 'sitemap.xml'), xml);
await fs.writeFile(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
console.log(`Generated sitemap.xml (${urls.length} URLs) and robots.txt for ${siteUrl}`);
