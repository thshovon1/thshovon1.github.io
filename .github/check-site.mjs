// Offline checks for this single-page site. Run with Node.js 20 or later.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const html = read('index.html');
const css = read('style.css');
const origin = 'https://thshovon1.github.io/';

// The current markup uses quoted attributes. Leave rendering and focus checks to a browser.
const matches = (pattern, source = html) => Array.from(source.matchAll(pattern), (m) => m[1]);
const ids = matches(/\sid=["']([^"']+)["']/g);
assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML id');
assert.equal(matches(/<(h1)\b/gi).length, 1, 'Expected a single page heading');
for (const names of matches(/\saria-(?:controls|labelledby|describedby)=["']([^"']+)["']/g)) {
  for (const id of names.split(/\s+/)) assert(ids.includes(id), 'Missing accessibility target #' + id);
}
for (const id of ['model', 'missing', 'results', 'papers', 'work', 'about', 'contact']) {
  assert(ids.includes(id), 'Links from papers and profiles rely on #' + id);
}

const manifest = JSON.parse(read('site.webmanifest'));
const references = [
  ...matches(/\s(?:src|href)=["']([^"']+)["']/g),
  ...matches(/\s(?:src|href)=["']([^"']+)["']/g, read('404.html')),
  ...matches(/url\(\s*["']?([^"')\s]+)/g, css),
  ...matches(/<loc>([^<]+)<\/loc>/g, read('sitemap.xml')),
  ...matches(/<meta property="og:image" content="([^"]+)"/g),
  ...manifest.icons.map((icon) => icon.src),
];
const assets = new Set();
for (const ref of references) {
  if (ref.startsWith('#')) {
    assert(ids.includes(ref.slice(1)), 'Broken section link ' + ref);
    continue;
  }
  const relative = ref.startsWith(origin) ? ref.slice(origin.length) : ref;
  if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(relative)) continue;
  const path = decodeURIComponent(relative.split(/[?#]/)[0]).replace(/^\.?\//, '');
  if (path) assets.add(path);
}
for (const path of assets) {
  const info = statSync(new URL(path, root));
  assert(info.isFile() && info.size > 0, 'Missing or empty file ' + path);
  if (path.endsWith('.js')) execFileSync(process.execPath, ['--check', path], { cwd: root });
}
for (const folder of ['assets/', 'assets/icons/', 'assets/fonts/', 'js/']) {
  for (const entry of readdirSync(new URL(folder, root), { withFileTypes: true })) {
    if (entry.isDirectory() || /LICENSE/.test(entry.name)) continue;
    assert(assets.has(folder + entry.name), 'Unused file ' + folder + entry.name);
  }
}

// The inline theme script only runs if its hash is in the content security policy.
for (const page of [html, read('404.html')]) {
  const hash = createHash('sha256').update(matches(/<script>([\s\S]*?)<\/script>/g, page)[0]).digest('base64');
  assert(page.includes(`'sha256-${hash}'`), 'Update the theme script hash to sha256-' + hash);
}

// Every colour token needs a value in both themes.
const tokens = (block) => new Set(matches(/(--(?:scene|mask|mark|bg|surface|ink|muted|line|coral|teal|amber|on|glow)[\w-]*):/g, block));
const [light, dark] = [/:root\{([\s\S]*?)\n\}/, /\.theme-dark\{([\s\S]*?)\n\}/].map((rule) => tokens(css.match(rule)[1]));
assert.deepEqual([...light].filter((token) => !dark.has(token)), [], 'Colour missing from the dark theme');

assert(html.includes('rel="canonical" href="' + origin + '"'), 'Check canonical URL');
const schema = matches(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).flatMap((json) => JSON.parse(json)['@graph']);
assert(schema.some((item) => item['@type'] === 'ProfilePage' && item.url === origin), 'Check profile schema');

// The owner goes by one name on the page. The full name belongs only in the structured data.
const visible = html.replace(/<script[\s\S]*?<\/script>/g, '');
assert(!/tanvir|hassan/i.test(visible), 'Use only the name Shovon in visible text and metadata');

const papers = matches(/<article\b[^>]*\bdata-status="([^"]+)"/g);
const filters = matches(/<button\b[^>]*\bdata-filter="([^"]+)"/g);
assert(papers.length > 0 && filters.includes('all'), 'Missing papers or All filter');
assert.equal(matches(/<article class="card (paper)"/g).length, papers.length, 'A paper is missing its status');
for (const status of papers) {
  assert(status !== 'all' && filters.includes(status), 'Unfilterable paper status ' + status);
}
const count = (status) => papers.filter((item) => item === status).length;
assert(html.includes(`${count('published')} published<span>${count('accepted')} accepted, ${count('review')} under review`),
  'The paper counts under the hero do not match the list');
const articles = schema.filter((item) => item['@type'] === 'ScholarlyArticle');
for (const doi of matches(/href="https:\/\/doi\.org\/([^"]+)"/g)) {
  assert(articles.some((item) => item.identifier?.value === doi), 'Structured data is missing DOI ' + doi);
}

const cv = matches(/<a\b(?=[^>]*href="([^"]+)")[^>]*>\s*(?:View |Download )?CV\b/gi);
assert(cv.length >= 2 && new Set(cv).size === 1, 'Keep CV links consistent');
assert.equal(readFileSync(new URL(cv[0], root)).subarray(0, 5).toString(), '%PDF-', 'Invalid CV header');
assert(statSync(new URL('.nojekyll', root)).isFile(), 'Missing GitHub Pages marker');
console.log('Verified', assets.size, 'local files,', papers.length, 'papers, section links, themes and metadata.');
