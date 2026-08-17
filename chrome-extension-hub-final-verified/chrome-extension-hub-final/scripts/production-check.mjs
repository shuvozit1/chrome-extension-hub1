import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const htmlFiles = ['index.html','extension.html','download.html','privacy.html','admin.html','404.html'];
const jsDir = path.join(root, 'js');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(root, file));
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

for (const file of htmlFiles) {
  if (!exists(file)) { fail(`Missing required page: ${file}`); continue; }
  const source = read(file);
  if (!/<html\b[^>]*\blang="[^"]+"/i.test(source)) fail(`${file}: missing html lang attribute`);
  if (!/<meta\b[^>]*name="viewport"/i.test(source)) fail(`${file}: missing viewport metadata`);
  if (!/<title>[^<]+<\/title>/i.test(source)) fail(`${file}: missing title`);
  if (!/class="[^"]*skip-link[^"]*"/i.test(source)) fail(`${file}: missing skip link`);
  if (!/<main\b/i.test(source)) fail(`${file}: missing main landmark`);

  const ids = [...source.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  if (duplicates.length) fail(`${file}: duplicate ids: ${duplicates.join(', ')}`);

  for (const match of source.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const ref = match[1];
    if (!ref || /^(?:https?:|mailto:|tel:|#|data:|blob:)/i.test(ref)) continue;
    if (ref.startsWith('/extensions/') || ['/privacy/','/admin','/download'].includes(ref)) continue;
    const clean = ref.split(/[?#]/)[0];
    if (!clean || clean === '/') continue;
    const relative = clean.startsWith('/') ? clean.slice(1) : clean;
    if (!exists(relative)) fail(`${file}: broken local reference: ${ref}`);
  }
}

for (const name of fs.readdirSync(jsDir).filter((name) => name.endsWith('.js'))) {
  try { execFileSync(process.execPath, ['--check', path.join(jsDir, name)], { stdio: 'pipe' }); }
  catch { fail(`JavaScript syntax failed: js/${name}`); }
}

for (const file of ['css/style.css','css/admin.css']) {
  const source = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  for (const char of source) {
    if (char === '{') depth += 1;
    if (char === '}') depth -= 1;
    if (depth < 0) break;
  }
  if (depth !== 0) fail(`${file}: unbalanced CSS braces`);
}

try { JSON.parse(read('vercel.json')); } catch { fail('vercel.json is invalid JSON'); }
try { JSON.parse(read('package.json')); } catch { fail('package.json is invalid JSON'); }

const browserJs = fs.readdirSync(jsDir).filter((name) => name.endsWith('.js')).map((name) => read(`js/${name}`)).join('\n');
if (/sb_secret_[A-Za-z0-9_-]{8,}/.test(browserJs)) fail('Potential Supabase secret key in browser JavaScript');
if (/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(htmlFiles.map(read).join('\n'))) fail('Render-blocking Google Fonts dependency still present');
if (/unsafe-inline/.test(read('_headers')) || /unsafe-inline/.test(read('vercel.json'))) fail('CSP still allows unsafe-inline');
if (!/extension-quarantine/.test(read('supabase/migrations/20260818000300_security_hardening.sql'))) fail('Security hardening migration appears incomplete');
if (!exists('supabase/migrations/20260818000400_final_integration.sql')) fail('Final integration migration 004 is missing');
if (!exists('supabase/migrations/20260818000500_default_categories.sql')) fail('Default production category migration 005 is missing');
if (!/interval '10 minutes'/.test(read('supabase/migrations/20260818000400_final_integration.sql'))) fail('Final download dedupe migration appears incomplete');
if (!exists('supabase/migrations/20260818000600_atomic_download_dedupe.sql')) fail('Atomic download dedupe migration 006 is missing');
if (!/on conflict \(extension_id, dedupe_key\) do update/i.test(read('supabase/migrations/20260818000600_atomic_download_dedupe.sql'))) fail('Atomic download dedupe migration is missing conflict-safe upsert logic');
if (!exists('supabase/migrations/20260818000700_storage_buckets.sql')) fail('Storage bucket provisioning migration 007 is missing');
if (!/extension-media/.test(read('supabase/migrations/20260818000700_storage_buckets.sql')) || !/extension-quarantine/.test(read('supabase/migrations/20260818000700_storage_buckets.sql')) || !/extension-packages/.test(read('supabase/migrations/20260818000700_storage_buckets.sql'))) fail('Storage bucket migration does not define all required buckets');
if (!/published: false/.test(read('js/data-service.js')) || !/update\(\{ published: true/.test(read('js/data-service.js'))) fail('New extension publish-after-upload safeguard is missing');
if (/\.info\(quarantinePath\)/.test(read('supabase/functions/validate-upload/index.ts'))) fail('Upload validator still relies on storage info() for file inspection');
if (!/Range: `bytes=0-\$\{byteCount - 1\}`/.test(read('supabase/functions/validate-upload/index.ts'))) fail('Upload validator is missing ranged byte inspection');
if (/aria-live="[^"]+"[^>]*aria-live="/.test(htmlFiles.map(read).join('\n'))) fail('Duplicate aria-live attribute detected');
if (!exists('supabase/functions/validate-upload/index.ts')) fail('validate-upload Edge Function missing');
if (!exists('supabase/functions/download-extension/index.ts')) fail('download-extension Edge Function missing');
if (/assets\/icons\/\.gitkeep/.test(read('js/data-service.js'))) fail('Broken icon fallback still points to .gitkeep');

const config = read('js/supabase-config.js');
if (/YOUR_PROJECT_REF|REPLACE_ME/.test(config)) warn('Supabase browser config still contains deployment placeholders');
if (/extension-hub\.example/.test(read('sitemap.xml')) || /extension-hub\.example/.test(read('robots.txt'))) warn('SEO files still use the reserved example domain; regenerate with SITE_URL before production');

console.log(`Production check: ${errors.length ? 'FAIL' : 'PASS'}`);
console.log(`Pages checked: ${htmlFiles.length}`);
console.log(`Warnings: ${warnings.length}`);
for (const message of warnings) console.log(`WARN: ${message}`);
for (const message of errors) console.error(`ERROR: ${message}`);
process.exit(errors.length ? 1 : 0);
