import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const rootFiles = [
  'index.html', 'extension.html', 'admin.html', 'download.html', 'privacy.html', '404.html',
  'robots.txt', 'sitemap.xml', '_headers', '_redirects'
];
const publicJs = [
  'ad-config.js', 'ad-system.js', 'admin-api.js', 'admin.js', 'data-service.js',
  'main.js', 'seo-config.js', 'seo-head.js', 'supabase-client.js', 'supabase-config.js'
];

function copyFile(relative) {
  const source = path.join(root, relative);
  const target = path.join(dist, relative);
  if (!fs.existsSync(source)) throw new Error(`Missing public file: ${relative}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

function copyTree(sourceDir, targetDir) {
  fs.mkdirSync(targetDir, { recursive: true });
  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const src = path.join(sourceDir, entry.name);
    const dst = path.join(targetDir, entry.name);
    if (entry.isDirectory()) copyTree(src, dst);
    else if (entry.isFile()) fs.copyFileSync(src, dst);
  }
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
rootFiles.forEach(copyFile);
copyTree(path.join(root, 'css'), path.join(dist, 'css'));
copyTree(path.join(root, 'assets'), path.join(dist, 'assets'));
for (const file of publicJs) copyFile(path.join('js', file));

const forbidden = ['supabase', 'docs', 'scripts', 'tests', '.env', '.git', 'package.json', 'README.md'];
for (const name of forbidden) {
  if (fs.existsSync(path.join(dist, name))) throw new Error(`Internal path leaked into dist/: ${name}`);
}
console.log(`Public deploy built at ${dist}`);
