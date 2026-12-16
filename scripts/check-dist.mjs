#!/usr/bin/env node
/**
 * Checks the built site in website/dist. Run after `npm run build`.
 *
 *   - every public route and machine-readable file exists
 *   - the schema, examples and spec text are byte-identical to their sources
 *   - every JSON file parses and has an extension Cloudflare Pages serves as
 *     application/json
 *   - every internal link, including #fragments, resolves
 *   - every page has a title, description and canonical URL
 *   - nothing from the old placeholder page survives
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'website', 'dist');
const SITE = 'https://fundspec.org';
const problems = [];
const fail = (message) => problems.push(message);

if (!existsSync(dist)) {
  console.error('website/dist does not exist. Run `npm run build` first.');
  process.exit(1);
}

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const files = walk(dist);
const has = (path) => existsSync(join(dist, path));

// 1. Routes and files that must exist.
const exampleNames = readdirSync(join(root, 'examples')).filter((name) => name.endsWith('.json'));
const invalidNames = readdirSync(join(root, 'examples', 'invalid')).filter((name) => name.endsWith('.json'));
const required = [
  'index.html',
  '404.html',
  'spec/index.html',
  'spec/v0.1/index.html',
  'spec/v0.1/fundspec.md',
  'index.md',
  'spec/index.md',
  'spec/v0.1/index.md',
  'examples/index.md',
  'generator/index.md',
  'validator/index.md',
  'agents/index.html',
  'agents/index.md',
  'skill/SKILL.md',
  'skills/fundspec/SKILL.md',
  'skills/find-investors/SKILL.md',
  'examples/index.html',
  'generator/index.html',
  'validator/index.html',
  'schema/v0.1.json',
  'llms.txt',
  'robots.txt',
  'sitemap.xml',
  'favicon.svg',
  'logo.png',
  '_headers',
  ...exampleNames.map((name) => `examples/${name}`),
  ...invalidNames.map((name) => `examples/invalid/${name}`),
];
for (const path of required) if (!has(path)) fail(`missing: ${path}`);

// 2. Served sources are the canonical files, byte for byte.
const same = (built, source) => {
  if (!has(built)) return;
  if (!readFileSync(join(dist, built)).equals(readFileSync(join(root, source)))) fail(`${built} differs from ${source}`);
};
same('schema/v0.1.json', 'spec/v0.1/schema.json');
same('spec/v0.1/fundspec.md', 'spec/v0.1/fundspec.md');
same('spec/v0.1/index.md', 'spec/v0.1/fundspec.md');
if (has('skill/SKILL.md') && has('skills/fundspec/SKILL.md') && !readFileSync(join(dist, 'skill/SKILL.md')).equals(readFileSync(join(dist, 'skills/fundspec/SKILL.md')))) {
  fail('skill/SKILL.md and skills/fundspec/SKILL.md differ');
}
for (const name of exampleNames) same(`examples/${name}`, `examples/${name}`);
for (const name of invalidNames) same(`examples/invalid/${name}`, `examples/invalid/${name}`);

// 3. JSON files parse (except the one that is malformed on purpose).
for (const file of files.filter((path) => path.endsWith('.json'))) {
  const name = relative(dist, file);
  if (name === 'examples/invalid/malformed.json') continue;
  try {
    JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`${name} is not valid JSON: ${error.message}`);
  }
}
if (has('schema/v0.1.json')) {
  const schema = JSON.parse(readFileSync(join(dist, 'schema/v0.1.json'), 'utf8'));
  if (schema.$id !== `${SITE}/schema/v0.1.json`) fail(`schema $id is ${schema.$id}`);
}

// 4. Pages: metadata, ids and links.
const pages = files.filter((path) => path.endsWith('.html'));
const pageIds = new Map();
const attr = (html, pattern) => pattern.exec(html)?.[1];

for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const name = relative(dist, file);
  pageIds.set(name, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])));

  if (!attr(html, /<title>([^<]+)<\/title>/)) fail(`${name}: no <title>`);
  if (!attr(html, /<meta name="description" content="([^"]+)"/)) fail(`${name}: no meta description`);
  if (!/<html lang="en">/.test(html)) fail(`${name}: no lang attribute`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) fail(`${name}: expected exactly one <h1>`);
  if (name !== '404.html') {
    const expected = `${SITE}/${name.replace(/index\.html$/, '')}`;
    const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
    if (canonical !== expected) fail(`${name}: canonical is ${canonical}, expected ${expected}`);
    if (!/<meta property="og:title"/.test(html)) fail(`${name}: no og:title`);
  }
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const duplicate = ids.find((id, index) => ids.indexOf(id) !== index);
  if (duplicate) fail(`${name}: duplicate id "${duplicate}"`);
  if (/Coming soon|lorem ipsum/i.test(html)) fail(`${name}: placeholder text`);
}

const resolve = (path) => {
  const clean = decodeURIComponent(path).replace(/^\//, '');
  if (clean === '' || clean.endsWith('/')) return `${clean}index.html`;
  if (has(clean) && statSync(join(dist, clean)).isFile()) return clean;
  if (has(`${clean}/index.html`)) return `${clean}/index.html`;
  return undefined;
};

let linkCount = 0;
for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const name = relative(dist, file);
  const base = `/${name.replace(/index\.html$/, '')}`;
  for (const [, raw] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const href = raw.replace(/&amp;/g, '&');
    let url;
    if (href.startsWith(SITE)) url = new URL(href);
    else if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) continue;
    else url = new URL(href, `${SITE}${base}`);
    linkCount += 1;
    const target = resolve(url.pathname);
    if (!target || !has(target)) {
      fail(`${name}: broken link ${href}`);
      continue;
    }
    if (url.hash && target.endsWith('.html')) {
      const id = decodeURIComponent(url.hash.slice(1));
      if (id !== 'main' && !pageIds.get(target)?.has(id)) fail(`${name}: no #${id} in ${target} (${href})`);
    }
  }
}

// 5. Links into the site from the canonical sources resolve too.
const sources = ['spec/v0.1/fundspec.md', 'spec/v0.1/schema.json', 'README.md', 'CONTRIBUTING.md', 'CHANGELOG.md', 'spec/PROCESS.md'];
for (const source of sources) {
  if (!existsSync(join(root, source))) continue;
  const text = readFileSync(join(root, source), 'utf8');
  for (const [raw] of text.matchAll(/https:\/\/fundspec\.org[^\s)>"'`\]]*/g)) {
    const url = new URL(raw.replace(/[.,;]+$/, ''));
    linkCount += 1;
    const target = resolve(url.pathname);
    if (!target || !has(target)) fail(`${source}: ${url.href} is not a built route`);
    else if (url.hash && target.endsWith('.html') && !pageIds.get(target)?.has(url.hash.slice(1))) fail(`${source}: no ${url.hash} in ${target}`);
  }
}

// 6. Sitemap, llms.txt and the Markdown pages point at real files.
const markdownPages = files.filter((path) => path.endsWith('.md')).map((path) => relative(dist, path));
for (const listing of ['sitemap.xml', 'llms.txt', ...markdownPages]) {
  if (!has(listing)) continue;
  const text = readFileSync(join(dist, listing), 'utf8');
  for (const [raw] of text.matchAll(/https:\/\/fundspec\.org[^\s<>)"'`]*/g)) {
    linkCount += 1;
    if (!resolve(new URL(raw.replace(/[.,;]+$/, '')).pathname)) fail(`${listing}: ${raw} is not a built route`);
  }
}

// 7. Every HTML page names its Markdown version and the llms.txt that covers it.
for (const file of pages) {
  const name = relative(dist, file);
  if (name === '404.html') continue;
  const html = readFileSync(file, 'utf8');
  const expected = `/${name.replace(/index\.html$/, 'index.md')}`;
  const alternate = attr(html, /<link rel="alternate" type="text\/markdown" href="([^"]+)"/);
  if (alternate !== expected) fail(`${name}: Markdown alternate is ${alternate}, expected ${expected}`);
  if (!/<link rel="describedby"[^>]*href="\/llms\.txt"/.test(html)) fail(`${name}: no rel="describedby" link to /llms.txt`);
}

// 8. llms.txt has the structure the proposal at llmstxt.org describes: one H1
// first, a blockquote summary, and H2 sections whose list items start with a link.
if (has('llms.txt')) {
  const lines = readFileSync(join(dist, 'llms.txt'), 'utf8').split('\n');
  if (!lines[0].startsWith('# ')) fail('llms.txt: must start with an H1');
  if (lines.filter((line) => line.startsWith('# ')).length !== 1) fail('llms.txt: expected exactly one H1');
  if (!lines.find((line) => line.trim() !== '' && !line.startsWith('# '))?.startsWith('> ')) fail('llms.txt: the H1 must be followed by a blockquote summary');
  let inSection = false;
  for (const line of lines) {
    if (line.startsWith('## ')) inSection = true;
    else if (inSection && line.startsWith('- ') && !/^- \[[^\]]+\]\([^)\s]+\)(: .+)?$/.test(line)) fail(`llms.txt: list item is not "[name](url): notes": ${line}`);
    else if (inSection && /^#{3,} /.test(line)) fail(`llms.txt: heading inside a file-list section: ${line}`);
  }
  for (const [, url] of lines.join('\n').matchAll(/\]\((https:\/\/fundspec\.org[^)]+)\)/g)) {
    if (/\/$/.test(new URL(url).pathname)) fail(`llms.txt: ${url} is an HTML page; link the Markdown version`);
  }
}

if (problems.length > 0) {
  console.error(`check-dist: ${problems.length} problem(s)\n`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(`check-dist: ok. ${pages.length} pages, ${required.length} required files, ${linkCount} internal links checked.`);
