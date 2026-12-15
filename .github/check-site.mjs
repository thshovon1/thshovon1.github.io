// Offline checks for this single-page site. Run with Node.js 20 or later.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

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

const references = [
  ...matches(/\s(?:src|href)=["']([^"']+)["']/g),
  ...matches(/url\(\s*["']?([^"')\s]+)/g, css),
  ...matches(/<loc>([^<]+)<\/loc>/g, read('sitemap.xml')),
  ...matches(/<meta property="og:image" content="([^"]+)"/g),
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
assert(html.includes('rel="canonical" href="' + origin + '"'), 'Check canonical URL');
const schema = matches(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).flatMap((json) => JSON.parse(json));
assert(schema.some((item) => item['@type'] === 'ProfilePage' && item.url === origin), 'Check profile schema');

const papers = matches(/<article\b[^>]*\bdata-status="([^"]+)"/g);
const filters = matches(/<button\b[^>]*\bdata-filter="([^"]+)"/g);
assert(papers.length > 0 && filters.includes('all'), 'Missing papers or All filter');
assert.equal(matches(/<article class="card"/g).length, papers.length, 'A paper is missing its status');
for (const status of papers) {
  assert(status !== 'all' && filters.includes(status), 'Unfilterable paper status ' + status);
}
assert(/synthetic/i.test(html.split('class="comparison"')[1]?.split('</section>')[0] || ''),
  'Label the synthetic MRI comparison');
const cv = matches(/<a\b(?=[^>]*href="([^"]+)")[^>]*>\s*(?:View |Download )?CV\b/gi);
assert(cv.length >= 2 && new Set(cv).size === 1, 'Keep CV links consistent');
for (const path of assets) {
  const info = statSync(new URL(path, root));
  assert(info.isFile() && info.size > 0, 'Missing or empty file ' + path);
  if (path.endsWith('.js')) execFileSync(process.execPath, ['--check', path], { cwd: root });
}
assert(statSync(new URL('.nojekyll', root)).isFile(), 'Missing GitHub Pages marker');
assert.equal(readFileSync(new URL(cv[0], root)).subarray(0, 5).toString(), '%PDF-', 'Invalid CV header');
console.log('Verified', assets.size, 'local files,', papers.length, 'papers, section links and metadata.');
