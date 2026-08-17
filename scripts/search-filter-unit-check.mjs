import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');

const nullNode = null;
const document = {
  title: '',
  body: { classList: { contains: (name) => name === 'admin-body', add() {}, remove() {} } },
  querySelector: () => nullNode,
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => ({ dataset: {}, className: '', innerHTML: '', append() {}, setAttribute() {}, addEventListener() {} }),
};
const windowObject = {
  location: { pathname: '/', search: '', href: 'https://example.test/' },
  history: { replaceState() {} },
  SEOBridge: null,
};
const context = vm.createContext({
  console,
  document,
  window: windowObject,
  URL,
  URLSearchParams,
  Intl,
  HTMLElement: class {},
  HTMLImageElement: class {},
  SupabaseBridge: { configured: false, config: {} },
  DataService: {},
  setTimeout,
  clearTimeout,
});

vm.runInContext(source, context, { filename: 'js/main.js' });
vm.runInContext(`
  extensionCatalog = [
    {id:'a',name:'Focus Flow',description:'Block distractions',longDescription:['Deep work timer'],developer:{name:'Northstar Labs'},category:'Productivity',keywords:['pomodoro','focus'],features:['Timer']},
    {id:'b',name:'Safe Browse',description:'Privacy indicators',longDescription:['Safer browsing'],developer:{name:'ClearPath Software'},category:'Security',keywords:['privacy','security'],features:['Warnings']},
    {id:'c',name:'Dev Inspector',description:'Inspect CSS layouts',longDescription:['Frontend helper'],developer:{name:'Pixel Forge'},category:'Developer Tools',keywords:['css','frontend'],features:['Spacing']}
  ];
`, context);

const cases = [
  ["searchExtensions('Focus Flow').map(x=>x.id).join(',')", 'a', 'name search'],
  ["searchExtensions('privacy indicators').map(x=>x.id).join(',')", 'b', 'description search'],
  ["searchExtensions('Pixel Forge').map(x=>x.id).join(',')", 'c', 'developer search'],
  ["searchExtensions('pomodoro').map(x=>x.id).join(',')", 'a', 'keyword search'],
  ["filterExtensions('privacy','Security').map(x=>x.id).join(',')", 'b', 'combined category + search'],
  ["filterExtensions('privacy','Productivity').length", 0, 'category excludes nonmatching result'],
  ["searchExtensions('definitely-no-match').length", 0, 'no-result query'],
];

let failed = 0;
for (const [expression, expected, label] of cases) {
  const actual = vm.runInContext(expression, context);
  const ok = actual === expected;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : ` — expected ${expected}, got ${actual}`}`);
  if (!ok) failed += 1;
}
console.log(`\n${cases.length - failed}/${cases.length} search/filter unit checks passed.`);
if (failed) process.exit(1);
