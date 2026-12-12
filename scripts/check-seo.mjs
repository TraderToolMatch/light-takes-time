import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const { routes } = JSON.parse(read('lib/distances.json'));
const root = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://lighttakestime.com/');
const pages = '.next/server/app/';
const robots = read(pages + 'robots.txt.body');
assert.match(robots, /User-Agent: \*\s+Allow: \//i);
assert.ok(robots.includes('Sitemap: ' + root.href + 'sitemap.xml'));
const urls = [...read(pages+'sitemap.xml.body').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const titles = new Set(), descriptions = new Set();
const home = read(pages+'index.html');
assert.equal(urls.length, routes.length+1);
for (const r of [null, ...routes]) {
  const path = r ? 'light-travel-time/' + r.slug : '';
  const html = r ? read(pages+path+'.html') : home;
  const url = new URL(path, root).href;
  assert.ok(urls.includes(url));
  const image = new URL('assets/light-takes-time.jpg', root).href;
  assert.ok(html.includes('property="og:image" content="' + image + '"'));
  assert.ok(html.includes('name="twitter:image" content="' + image + '"'));
  assert.ok(html.includes('href="/assets/light-180.png"'));
  assert.ok(html.includes('href="/assets/light-icon.svg"'));
  assert.ok(html.includes('src="/assets/light-mark.svg"'));
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  assert.equal(canonical.length, 1);
  assert.equal(new URL(canonical[0][1]).href,url);
  assert.ok(html.includes('name="robots" content="index, follow'));
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.ok(ld['@graph'].some(n=>n.url===url));
  titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
  descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
  if(r) {
    assert.ok(home.includes('href="/' + path + '"'));
    assert.ok(html.includes('href="/?route=' + r.id + '"'));
    assert.ok(html.includes(r.km.toLocaleString('en-US')));
  }
}
assert.equal(titles.size,urls.length);
assert.equal(descriptions.size,urls.length);
console.log('Verified five canonical pages, titles, descriptions, internal links, JSON-LD, robots.txt and sitemap.xml.');
