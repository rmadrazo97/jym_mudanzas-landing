// Checks for the JCARGO site. No dependencies.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { crearEnlace, crearMensaje, describirRuta, validar } from '../public/app.js';
import worker from '../src/index.js';

const root = new URL('../public/', import.meta.url);
const read = (name, base = root) => readFileSync(new URL(name, base), 'utf8');
const index = read('index.html');
const pages = ['index.html', '404.html', 'aviso-legal.html', 'privacidad.html'];

for (const page of pages) {
  test(`jcargo ${page}: Spanish, one title, one h1, working local links`, () => {
    const html = read(page);
    assert.match(html, /<html lang="es">/);
    assert.doesNotMatch(html, /PENDIENTE/);
    assert.equal(html.match(/<title>[^<]+<\/title>/g)?.length, 1);
    assert.equal(html.match(/<h1[ >]/g)?.length, 1);
    const ids = (text) => new Set([...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const [path, hash] = url.split('#');
      if (path === '' || path === '/') { if (hash) assert.ok(ids(path ? index : html).has(hash), url); }
      else if (path.startsWith('/')) assert.ok(existsSync(new URL(path.slice(1), root)), url);
    }
  });
}

test('jcargo: every destination has a road, a place on the map and a distance', () => {
  const options = [...index.matchAll(/<option value="([^"]+)" data-km="(\d+)" data-via="(A-[1-6])"/g)];
  assert.ok(options.length >= 10);
  for (const [, city, km] of options) {
    assert.ok(index.includes(`id="ruta-${city}"`) && index.includes(`data-ciudad="${city}"`), city);
    assert.ok(Number(km) > 100 && Number(km) < 700, city);
  }
  for (const road of ['ruta-madrid', 'ruta-europa']) assert.ok(index.includes(`id="${road}"`));
});

test('jcargo: the sign gives distances only for listed cities', () => {
  assert.equal(describirRuta({ valor: 'sevilla', nombre: 'Sevilla', km: 530 }).km, 'Unos 530 km por carretera');
  for (const valor of ['madrid', 'otra', 'europa']) assert.doesNotMatch(describirRuta({ valor, km: NaN }).km, /NaN|\d/);
});

test('jcargo: the WhatsApp message keeps the route and goes to the right number', () => {
  const datos = { servicio: 'Mudanza completa', origen: 'Madrid', destino: 'A Coruña & cía', fecha: '2027-03-05', accesos: '', detalles: 'Sofá\ny 20 cajas' };
  assert.equal(crearMensaje(datos), 'Hola JCARGO, quiero pedir un presupuesto:\n- Servicio: Mudanza completa\n- Origen: Madrid\n- Destino: A Coruña & cía\n- Fecha aproximada: 05/03/2027\n- Qué llevo: Sofá y 20 cajas');
  assert.equal(new URL(crearEnlace(datos)).searchParams.get('text'), crearMensaje(datos));
  assert.match(crearEnlace(datos), /^https:\/\/wa\.me\/34613511482\?/);
  assert.deepEqual(Object.keys(validar({ origen: ' ', destino: '' })), ['origen', 'destino']);
});

test('jcargo: JSON-LD and llms.txt match the visible questions', () => {
  const graph = JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const visible = [...index.matchAll(/<summary><h3>(.*?)<\/h3><\/summary><p>(.*?)<\/p>/g)].map(([, q, a]) => [q, a]);
  assert.ok(visible.length >= 6);
  assert.deepEqual(graph.find((n) => n['@type'] === 'FAQPage').mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), visible);
  for (const [q, a] of visible) assert.ok(read('llms.txt').includes(`### ${q}\n\n${a}`), q);
  assert.doesNotMatch(index, /aggregateRating/);
});

test('jcargo: every photo size and social image exists', () => {
  for (const [, set] of index.matchAll(/srcset="([^"]+)"/g)) for (const entry of set.split(', ')) assert.ok(existsSync(new URL(entry.split(' ')[0].slice(1), root)), entry);
  for (const [, path] of index.matchAll(/https:\/\/jcargo\.es\/([\w./-]+\.(?:jpg|png))/g)) assert.ok(existsSync(new URL(path, root)), path);
});

test('jcargo: http and www redirect to https://jcargo.es', async () => {
  const env = { ASSETS: { fetch: async () => new Response('ok') } };
  for (const url of ['http://jcargo.es/privacidad?a=1', 'https://www.jcargo.es/privacidad?a=1']) {
    const r = await worker.fetch(new Request(url), env);
    assert.equal(r.status, 301);
    assert.equal(r.headers.get('location'), 'https://jcargo.es/privacidad?a=1');
  }
  assert.match((await worker.fetch(new Request('https://jcargo.es/'), env)).headers.get('strict-transport-security'), /max-age/);
});

test('the two brands never mention each other in public', () => {
  const files = (dir) => readdirSync(dir).flatMap((name) => {
    const url = new URL(name, dir);
    if (statSync(url).isDirectory()) return files(new URL(`${name}/`, dir));
    return /\.(html|css|js|txt|xml)$|_headers$/.test(name) ? [url] : [];
  });
  for (const file of files(root)) assert.doesNotMatch(readFileSync(file, 'utf8'), /mudanzasjym|mudanzas_jym|\bJ&(amp;)?M\b|\bJyM\b/i, file.pathname);
  for (const file of files(new URL('../../public/', import.meta.url))) assert.doesNotMatch(readFileSync(file, 'utf8'), /jcargo/i, file.pathname);
});
