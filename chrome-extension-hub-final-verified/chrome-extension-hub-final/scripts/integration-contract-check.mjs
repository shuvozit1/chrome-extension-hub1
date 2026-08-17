import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(root, file));
const checks = [];
const check = (name, condition, detail = '') => checks.push({ name, ok: Boolean(condition), detail });
const has = (text, ...parts) => parts.every((part) => text.includes(part));

const main = read('js/main.js');
const data = read('js/data-service.js');
const adminApi = read('js/admin-api.js');
const admin = read('js/admin.js');
const uploadFn = read('supabase/functions/validate-upload/index.ts');
const downloadFn = read('supabase/functions/download-extension/index.ts');
const m1 = read('supabase/migrations/20260818000100_extension_hub_schema.sql');
const m2 = read('supabase/migrations/20260818000200_download_counter.sql');
const m3 = read('supabase/migrations/20260818000300_security_hardening.sql');
const m4 = read('supabase/migrations/20260818000400_final_integration.sql');
const m6 = read('supabase/migrations/20260818000600_atomic_download_dedupe.sql');
const index = read('index.html');
const detail = read('extension.html');
const adminHtml = read('admin.html');
const redirects = read('_redirects');
const headers = read('_headers');

// Public homepage/catalog/search/filter contract.
check('Homepage entry point exists', exists('index.html') && has(index, 'featured-grid', 'latest-grid', 'category-filter-list'));
check('Catalog loads dynamically from DataService', has(main, 'DataService.listPublishedExtensions()', 'DataService.listCategories()'));
check('Search indexes requested fields', has(main, 'extension.name', 'extension.description', 'extension.developer?.name', 'extension.keywords?.join'));
check('Search + category filtering are composed', has(main, 'function filterExtensions', "matches.filter((x)=>x.category===category)"));
check('No-result state is implemented', has(main, 'search-empty-state', 'matches.length'));
const requiredCategories = ['Productivity','Developer Tools','Education','Social Media','Security','Shopping','Entertainment','Utilities'];
const seed = read('supabase/seed.sql');
check('All 8 requested categories are seeded', requiredCategories.every((name) => seed.includes(`'${name}'`)));

// Detail route/data contract.
check('SEO-friendly extension route is used', has(main, '`/extensions/${encodeURIComponent(slug)}/`') && has(redirects, '/extensions/*'));
check('Detail page loads extension by slug', has(data, 'async function getExtensionBySlug') && has(main, 'renderExtensionDetail'));
check('Detail page has gallery/features/developer/download UI', has(detail, 'screenshot-gallery', 'feature-list', 'developer-name', 'detail-install-button'));

// Admin authentication and authorization contract.
check('Admin uses Supabase password auth', has(adminApi, 'auth.signInWithPassword', 'auth.getUser'));
check('Admin session is server-authorized by role RPC', has(data, "rpc('current_admin_role')") && has(m3, "role in ('admin', 'editor')"));
check('Admin UI gates privileged state', has(admin, 'getSession()', 'privileged: true'));
check('RLS is enabled on privileged tables', has(m1, 'alter table public.extensions enable row level security', 'alter table public.admin_profiles enable row level security'));

// CRUD and incomplete-publish safety.
check('Add starts unpublished', has(data, "insert({ ...payload, slug: values.slug, published: false })"));
check('New listing publishes only after uploads', data.indexOf("published: false") < data.indexOf("update({ published: true"));
check('Edit slug is immutable', has(data, 'Extension slugs are immutable after creation') && has(m3, 'prevent_extension_slug_change'));
check('Delete removes DB row before storage cleanup', data.indexOf("from('extensions').delete()") < data.indexOf('await removeStoredFiles(files || [])'));
check('Admin CRUD API is wired', has(adminApi, 'saveExtension', 'deleteExtension') && has(admin, 'AdminAPI.saveExtension', 'AdminAPI.deleteExtension'));

// Upload/storage security contract.
check('Browser uploads only to private quarantine bucket', has(data, "const QUARANTINE_BUCKET = 'extension-quarantine'") && !data.includes("storage.from('extension-media').upload") && !data.includes("storage.from('extension-packages').upload"));
check('Upload finalization is delegated to Edge Function', has(data, "functions.invoke('validate-upload'"));
check('Upload function requires admin/editor role', has(uploadFn, "rpc('current_admin_role')", "['admin', 'editor']"));
check('Upload function validates byte signatures', has(uploadFn, 'image/png', 'image/jpeg', 'image/webp', '0x43, 0x72, 0x32, 0x34', 'application/zip'));
check('Upload function enforces role-specific size caps', has(uploadFn, '2 * 1024 * 1024', '5 * 1024 * 1024', '50 * 1024 * 1024'));
check('Upload inspection uses ranged signed fetch', has(uploadFn, 'createSignedUrl', 'Range: `bytes=0-${byteCount - 1}`'));
check('Quarantine storage policy is per authenticated user', has(m3, "bucket_id = 'extension-quarantine'", "(storage.foldername(name))[1] = auth.uid()::text"));
check('Final buckets do not have browser insert policies after hardening', !/create policy[^;]*upload extension media[^;]*for insert/i.test(m3) && !/create policy[^;]*upload package objects[^;]*for insert/i.test(m3));
check('Extension file metadata insert/update is server-only', has(m3, 'revoke insert, update on public.extension_files from authenticated'));

// Database/data exposure contract.
check('Public reads are limited to published extensions', has(m3, 'using (published = true)'));
check('Site settings writes are admin-only', has(m3, 'Admins update site settings', 'public.is_current_user_admin()'));
check('Browser cannot mutate system download field', has(m3, 'system-owned rating/download counters', 'revoke insert, update on public.extensions from authenticated') && !/grant update \([^)]*download_count/is.test(m3));

// Download and counter contract.
check('Download function only selects published extension', has(downloadFn, ".eq('published', true)"));
check('Package is served by short-lived signed URL', has(downloadFn, "createSignedUrl(packageFile.path", 'SIGNED_URL_TTL_SECONDS'));
check('Signed URL is created before counter RPC', downloadFn.indexOf('createSignedUrl(packageFile.path') < downloadFn.indexOf("rpc('record_extension_download'"));
check('Client ID is hashed server-side', has(downloadFn, 'crypto.subtle.digest', 'extensionId}:${clientId'));
check('Counter is an atomic rolling 10-minute dedupe', has(m6, "interval '10 minutes'", 'on conflict (extension_id, dedupe_key) do update'));
check('Concurrent first downloads share the unique-key lock', has(m6, 'get diagnostics affected_rows = row_count', 'should_count := affected_rows = 1')); 
check('Counter RPC is service-role only', has(m6, 'revoke all on function public.record_extension_download(uuid, text) from public, anon, authenticated', 'grant execute on function public.record_extension_download(uuid, text) to service_role'));
check('Page refresh does not increment counter', !main.includes('download_count = download_count + 1') && !main.includes('downloadCount++'));
check('Updated download count is returned to UI', has(main, 'syncDownloadCount', 'download.downloadCount'));

// Production hardening/accessibility/deployment contract.
const browserConfig = read('js/supabase-config.js');
check('No service-role/secret key is embedded in browser config', !/supabasePublishableKey\s*:\s*['\"](?:sb_secret_|eyJ[^'\"]+)/i.test(browserConfig) && !/supabase(?:Secret|ServiceRole)Key\s*:/i.test(browserConfig));
check('Security headers are present', has(headers, 'Content-Security-Policy', 'X-Content-Type-Options', 'Strict-Transport-Security'));
check('Responsive viewport exists on main pages', ['index.html','extension.html','admin.html','download.html','privacy.html','404.html'].every((file) => /name="viewport"/.test(read(file))));
check('Skip links/accessibility hooks exist', has(index, 'skip-link') && has(detail, 'skip-link') && has(adminHtml, 'skip-link'));
check('No duplicate aria-live attributes on one element', !/aria-live="[^"]+"[^>]*aria-live="/i.test(index + detail + adminHtml));
check('All production migrations use timestamp filenames', ['20260818000100_extension_hub_schema.sql','20260818000200_download_counter.sql','20260818000300_security_hardening.sql','20260818000400_final_integration.sql','20260818000500_default_categories.sql','20260818000600_atomic_download_dedupe.sql','20260818000700_storage_buckets.sql'].every((name) => exists(`supabase/migrations/${name}`)));
check('Production categories do not require demo seed data', requiredCategories.every((name) => read('supabase/migrations/20260818000500_default_categories.sql').includes(`'${name}'`)));
const bucketMigration = read('supabase/migrations/20260818000700_storage_buckets.sql');
check('Production Storage buckets are migration-provisioned', ['extension-media','extension-quarantine','extension-packages'].every((name) => bucketMigration.includes(`'${name}'`)) && bucketMigration.includes('allowed_mime_types') && bucketMigration.includes('file_size_limit'));

const failed = checks.filter((item) => !item.ok);
for (const item of checks) console.log(`${item.ok ? 'PASS' : 'FAIL'}  ${item.name}${item.detail ? ` — ${item.detail}` : ''}`);
console.log(`\n${checks.length - failed.length}/${checks.length} integration contract checks passed.`);
if (failed.length) process.exit(1);
