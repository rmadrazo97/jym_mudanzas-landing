// Structural checks on the static files. No dependencies.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { servir } from '../src/sitio.js';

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

test('search engines can index every page except the 404, and no placeholder text is left', () => {
  assert.doesNotMatch(read('_headers'), /noindex/);
  for (const page of pages) {
    assert.equal(/noindex/.test(read(page)), page === '404.html', page);
    assert.doesNotMatch(read(page), /PENDIENTE/, page);
  }
  for (const page of ['index.html', 'portes/index.html', 'guardamuebles/index.html']) assert.match(read(page), /<meta name="robots" content="index, follow, max-image-preview:large">/, page);
});

test('http and www redirect to https://mudanzasjym.es', async () => {
  const env = { ASSETS: { fetch: async () => new Response('ok') } };
  for (const url of ['http://mudanzasjym.es/portes/?a=1', 'http://www.mudanzasjym.es/portes/?a=1', 'https://www.mudanzasjym.es/portes/?a=1']) {
    const r = await servir(new Request(url), env, null, 'mudanzasjym.es');
    assert.equal(r.status, 301);
    assert.equal(r.headers.get('location'), 'https://mudanzasjym.es/portes/?a=1');
  }
  assert.equal((await servir(new Request('https://mudanzasjym.es/portes/'), env, null, 'mudanzasjym.es')).status, 200);
});
