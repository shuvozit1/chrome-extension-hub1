import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
let errors = 0;
const fail = (msg) => { errors += 1; console.error(`ERROR: ${msg}`); };
const required = ['index.html','extension.html','admin.html','download.html','privacy.html','404.html','_headers','_redirects','robots.txt','sitemap.xml','js/supabase-config.js','js/main.js','js/data-service.js'];
for (const file of required) if (!fs.existsSync(path.join(dist, file))) fail(`Missing public artifact: ${file}`);
for (const name of ['supabase','docs','scripts','tests','.env.example','package.json','README.md','js/supabase-config.example.js']) {
  if (fs.existsSync(path.join(dist, name))) fail(`Internal artifact is publicly deployable: ${name}`);
}
const all = [];
function walk(dir) { for (const e of fs.readdirSync(dir,{withFileTypes:true})) { const p=path.join(dir,e.name); if(e.isDirectory()) walk(p); else all.push(p); } }
if (fs.existsSync(dist)) walk(dist);
const text = all.filter(p=>/\.(?:html|js|txt|xml)$/.test(p)).map(p=>fs.readFileSync(p,'utf8')).join('\n');
if (/sb_secret_[A-Za-z0-9_-]+|service[_-]?role\s*[:=]\s*["'][^"']+/i.test(text)) fail('Potential privileged Supabase credential found in dist/.');
const browserConfig = fs.readFileSync(path.join(dist, 'js', 'supabase-config.js'), 'utf8');
if (/YOUR_PROJECT_REF|REPLACE_ME/.test(browserConfig)) fail('Deployment placeholder remains in public Supabase config.');
const seoText = ['sitemap.xml','robots.txt'].map((name) => fs.readFileSync(path.join(dist, name), 'utf8')).join('\n');
if (/extension-hub\.example|your-domain\.example/.test(seoText)) fail('Example production domain remains in generated SEO files.');
if (errors) process.exit(1);
console.log(`Public surface check: PASS (${all.length} files)`);
