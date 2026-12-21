// Structural checks on the static files. No dependencies.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../public/', import.meta.url);
const read = (name) => readFileSync(new URL(name, root), 'utf8');

const pages = ['index.html', '404.html', 'aviso-legal.html', 'politica-privacidad.html', 'politica-cookies.html', 'portes/index.html', 'guardamuebles/index.html'];

for (const page of pages) {
  const html = read(page);

  test(`${page}: Spanish, one title, one h1`, () => {
    assert.match(html, /<html lang="es">/);
    assert.equal(html.match(/<title>[^<]+<\/title>/g)?.length, 1);
    assert.equal(html.match(/<h1[ >]/g)?.length, 1);
  });

  test(`${page}: local links and files exist`, () => {
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (url.startsWith('#')) assert.ok(ids.has(url.slice(1)), `no element for ${url}`);
      else if (url.startsWith('/') && url !== '/') {
        assert.ok(existsSync(new URL(url.slice(1).split(/[?#]/)[0], root)), `missing file ${url}`);
      }
    }
  });
}

test('index.html: canonical link points to mudanzasjym.es', () => {
  const head = read('index.html').split('</head>')[0];
  assert.match(head, /<link rel="canonical" href="https:\/\/mudanzasjym\.es\/">/);
});

// Go-live removes the banner, both noindex settings and this test together, in one change.
test('not launched: banner and noindex are in place', () => {
  assert.match(read('index.html'), /<meta name="robots" content="noindex">/);
  assert.match(read('index.html'), /class="banner"/);
  assert.match(read('_headers'), /X-Robots-Tag: noindex/);
  for (const page of pages) assert.match(read(page), /<meta name="robots" content="noindex">/, page);
});
