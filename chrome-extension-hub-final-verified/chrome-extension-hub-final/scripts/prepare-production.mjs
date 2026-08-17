import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteUrlRaw = String(process.env.SITE_URL || '').trim();
const supabaseUrlRaw = String(process.env.SUPABASE_URL || '').trim();
const publishableKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

let siteUrl;
let supabaseUrl;
try { siteUrl = new URL(siteUrlRaw); } catch { fail('SITE_URL must be a valid absolute HTTPS URL.'); }
try { supabaseUrl = new URL(supabaseUrlRaw); } catch { fail('SUPABASE_URL must be a valid absolute HTTPS URL.'); }
if (siteUrl.protocol !== 'https:') fail('SITE_URL must use HTTPS in production.');
if (supabaseUrl.protocol !== 'https:' || !/\.supabase\.co$/i.test(supabaseUrl.hostname)) fail('SUPABASE_URL must be an HTTPS *.supabase.co project URL.');
if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey)) {
  fail('SUPABASE_PUBLISHABLE_KEY must be a new browser-safe sb_publishable_ key. The automated preparation command intentionally rejects legacy JWT keys to avoid accidentally embedding a service-role JWT.');
}
if (/^sb_secret_/i.test(publishableKey)) fail('Secret Supabase keys must never be written to browser code.');

const configSource = `// Browser-safe production Supabase configuration.\n// This file may contain the public project URL and publishable/anon key only.\nwindow.EXTENSION_HUB_CONFIG = Object.freeze({\n  supabaseUrl: ${JSON.stringify(supabaseUrl.origin)},\n  supabasePublishableKey: ${JSON.stringify(publishableKey)}\n});\n`;
fs.writeFileSync(path.join(root, 'js', 'supabase-config.js'), configSource);

execFileSync(process.execPath, [path.join(root, 'scripts', 'generate-seo.mjs')], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, SITE_URL: siteUrl.origin, SUPABASE_URL: supabaseUrl.origin, SUPABASE_PUBLISHABLE_KEY: publishableKey }
});

console.log('Production public configuration prepared. Running verification...');
execFileSync('npm', ['run', 'verify'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
console.log('Production preparation complete.');
