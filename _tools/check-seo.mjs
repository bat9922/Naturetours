// Run from the site root with Node.js 22 or later. No network access required.
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = file => readFileSync(file, 'utf8');
const origin = 'https://' + read('CNAME').trim();
const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const lastModified = new Map([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([0-9-]+)<\/lastmod>/g)].map(m => [m[1], m[2]]));
const files = new Set(readdirSync('assets', { recursive: true }).map(f => 'assets/' + f.replaceAll('\\', '/')));
files.add('favicon.png');
const pages = new Map();
const titles = new Set();
const descriptions = new Set();
const redirects = [];
assert(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));

for (const file of readdirSync('.').filter(f => f.endsWith('.html'))) {
    const html = read(file);
    const url = origin + '/' + (file === 'index.html' ? '' : file);
    const one = pattern => {
        const hits = [...html.matchAll(pattern)];
        assert.equal(hits.length, 1, file + ' expected one ' + pattern);
        return hits[0][1].trim();
    };
    assert(!html.includes('http://' + new URL(origin).host), file + ' still uses HTTP');
    const canonical = one(/<link rel="canonical" href="([^"]+)"/g);
    if (html.includes('http-equiv="refresh"')) {
        const destination = one(/http-equiv="refresh" content="0; url=([^"]+)"/g);
        assert.equal(new URL(destination, url).href, canonical, file);
        redirects.push(canonical);
        continue;
    }
    if (/<meta name="robots" content="[^"]*noindex/i.test(html)) continue;
    assert.equal(canonical, url, file);
    const heading = one(/<h1\b[^>]*>(.*?)<\/h1>/gs).replace(/<span(?: class="guide-phrase")?>|<\/span>/g, '');
    const title = one(/<title>([^<]+)<\/title>/g);
    const desc = one(/<meta name="description" content="([^"]+)"/g);
    assert(heading && title && desc && !titles.has(title) && !descriptions.has(desc), file);
    titles.add(title);
    descriptions.add(desc);
    assert.equal(one(/property="og:url" content="([^"]+)"/g), url);
    assert.equal(one(/property="og:title" content="([^"]+)"/g), title);
    assert.equal(one(/property="og:description" content="([^"]+)"/g), desc);
    assert.equal(one(/name="twitter:title" content="([^"]+)"/g), title);
    assert.equal(one(/name="twitter:description" content="([^"]+)"/g), desc);
    const image = one(/property="og:image" content="([^"]+)"/g);
    const graph = JSON.parse(one(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/g))['@graph'];
    const entity = type => graph.find(e => e['@type'] === type);
    const isTour = /^kyrgyzstan-(south|central)-insect-tour\.html$/.test(file);
    const page = entity(file === 'index.html' || isTour ? 'WebPage' : 'Article');
    assert.equal(page.url, url);
    assert.equal(page.image, image);
    assert.equal(page.description, desc);
    assert.equal(page.headline, heading);
    assert.equal(page.publisher['@id'], entity('Organization')['@id']);
    if (isTour) {
        const trip = entity('TouristTrip');
        assert.equal(page.mainEntity['@id'], trip['@id']);
        assert.equal(trip.url, url);
        assert.equal(trip.name, heading);
        assert.equal(trip.provider['@id'], page.publisher['@id']);
        assert.equal(trip.offers.priceCurrency, 'JPY');
        assert(html.includes(trip.offers.price.toLocaleString('ja-JP') + '円'));
        assert.equal(trip.offers.validThrough, one(/<time datetime="([^"]+)"/g));
        assert.equal(entity('BreadcrumbList').itemListElement.at(-1).item, url);
        assert(html.includes('<ol class="tour-days">') && html.includes('class="tour-map"'));
        assert(lastModified.has(url));
    } else if (file !== 'index.html') {
        const date = one(/(?:<time datetime|<meta property="article:modified_time" content)="(\d{4}-\d{2}-\d{2})"/g);
        assert.equal(page.dateModified ?? page.datePublished, date, file);
        assert.equal(lastModified.get(url), date, file + ' sitemap date differs from article');
        assert.equal(page.author['@id'], entity('Organization')['@id']);
        assert.equal(entity('BreadcrumbList').itemListElement.at(-1).item, url);
    }
    for (const src of [image, entity('Organization').logo, ...Array.from(html.matchAll(/(?:src|href)="(assets\/[^"]+|favicon\.png)"/g), m => m[1]),
        ...Array.from(html.matchAll(/srcset="([^"]+)"/g)).flatMap(m => m[1].split(',').map(v => v.trim().split(' ')[0]))]) {
        const asset = new URL(src, url);
        assert(asset.origin === origin && files.has(asset.pathname.slice(1)), file + ' missing asset ' + src);
    }
    pages.set(url, html);
}
assert.deepEqual(urls.sort(), [...pages.keys()].sort(), 'Sitemap does not match canonical pages');
for (const url of redirects) assert(pages.has(url), 'Invalid redirect target ' + url);
const reached = new Set([origin + '/']);
for (const url of reached) {
    for (const [, href] of pages.get(url).matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) {
        const link = new URL(href, url);
        if (link.origin !== origin) continue;
        // Full-size gallery photos are assets, not pages in the sitemap.
        if (/\.(?:webp|jpg)$/.test(link.pathname) && files.has(link.pathname.slice(1))) continue;
        const target = origin + link.pathname;
        assert(pages.has(target), url + ' has broken link ' + href);
        if (link.hash) assert(pages.get(target).includes('id="' + link.hash.slice(1) + '"'), url + ' missing anchor ' + href);
        reached.add(target);
    }
}
assert.equal(reached.size, pages.size, 'Some pages cannot be reached from the homepage');
console.log('SEO checks passed for ' + pages.size + ' pages and ' + redirects.length + ' redirects.');
