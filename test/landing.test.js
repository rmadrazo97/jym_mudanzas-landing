// Content checks for the landing page, legal pages and quote form. No dependencies.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { buildWhatsAppMessage, buildWhatsAppUrl, SERVICE_LINKS, SERVICES, validateQuote } from '../public/app.js';
import { describeLoad, HOMES, ITEMS, pack, TRUCK } from '../public/camion.js';

const root = new URL('../public/', import.meta.url);
const read = (name) => readFileSync(new URL(name, root), 'utf8');
const index = read('index.html');
const legalPages = ['aviso-legal.html', 'politica-privacidad.html', 'politica-cookies.html'];
const EMAIL = 'contacto@mudanzasjym.es';

// Every text file served from public/.
function siteFiles(dir = root, prefix = '') {
  return readdirSync(dir).flatMap((name) => {
    const url = new URL(name, dir);
    if (statSync(url).isDirectory()) return siteFiles(new URL(`${name}/`, dir), `${prefix}${name}/`);
    return /\.(html|css|js|svg|txt|json|xml)$|^_headers$/.test(name) ? [`${prefix}${name}`] : [];
  });
}

const valid = {
  servicio: 'Mudanza completa',
  origen: 'C. Portugal, 3, Pozuelo de Alarcón',
  destino: 'Calle de la Montaña & Peñalara, Madrid',
  ascensor: 'Solo en uno',
  fecha: '2027-03-05',
  nombre: 'Íñigo Muñoz',
  telefono: '600 123 456',
  privacidad: true,
};

test('index.html: the nine sections are in the specified order', () => {
  const order = ['inicio', 'carga', 'servicios', 'como-trabajamos', 'opiniones', 'zona', 'presupuesto', 'preguntas-frecuentes', 'empezamos'];
  const found = [...index.matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(found, order);
});

test('index.html: both tel links and the WhatsApp links are present', () => {
  assert.match(index, /href="tel:\+34680994657"/);
  assert.match(index, /href="tel:\+34650559158"/);
  assert.match(index, /href="https:\/\/wa\.link\/4qg6uy"/);
  assert.match(index, /class="bar-whatsapp" href="https:\/\/wa\.link\/4qg6uy"/);
  assert.match(index, /class="bar-call" href="tel:\+34680994657"/);
  for (const [, href] of index.matchAll(/href="(tel:[^"]+)"/g)) {
    assert.ok(['tel:+34680994657', 'tel:+34650559158'].includes(href), href);
  }
});

test('WhatsApp message keeps accents, ñ and & and is properly encoded', () => {
  const message = buildWhatsAppMessage(valid);
  assert.match(message, /^Hola, Transportes J&M\. Quiero pedir un presupuesto:/);
  assert.match(message, /- Servicio: Mudanza completa/);
  assert.match(message, /- Origen: C\. Portugal, 3, Pozuelo de Alarcón/);
  assert.match(message, /- Destino: Calle de la Montaña & Peñalara, Madrid/);
  assert.match(message, /- Ascensor: Solo en uno/);
  assert.match(message, /- Fecha aproximada: 05\/03\/2027/);
  assert.match(message, /- Nombre: Íñigo Muñoz/);
  assert.match(message, /- Teléfono: 600 123 456/);

  const url = buildWhatsAppUrl(valid);
  assert.ok(url.startsWith('https://wa.me/34680994657?text='));
  const query = url.split('?text=')[1];
  assert.doesNotMatch(query, /[&\s#ñÑáéíóúÍ]/, 'raw characters must be encoded');
  assert.match(query, /%26/);
  assert.match(query, /%C3%B1/);
  assert.equal(new URL(url).searchParams.get('text'), message);
});

test('WhatsApp message: optional fields get a readable fallback', () => {
  const message = buildWhatsAppMessage({ ...valid, servicio: 'Guardamuebles', destino: '', fecha: '' });
  assert.match(message, /- Destino: Sin destino \(guardamuebles\)/);
  assert.match(message, /- Fecha aproximada: Sin fecha concreta/);
});

test('WhatsApp message carries the truck list only when there is one', () => {
  assert.doesNotMatch(buildWhatsAppMessage(valid), /Lista/);
  const lista = describeLoad(['sofa', 'caja', 'caja']);
  assert.equal(lista, '2 cajas, 1 sofá');
  assert.ok(buildWhatsAppMessage({ ...valid, lista }).includes(`- Lista: ${lista}`));
});

test('truck: every piece fits inside, on the floor or on another piece, without overlaps', () => {
  for (const [name, home] of Object.entries(HOMES)) {
    const ids = Object.entries(home).flatMap(([id, amount]) => new Array(amount).fill(id));
    const boxes = pack(ids).map((place) => ({ ...place, w: ITEMS[place.id].w, h: ITEMS[place.id].h }));
    assert.equal(boxes.length, ids.length);
    for (const a of boxes) {
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= TRUCK.width && a.y + a.h <= TRUCK.height, `${name}: ${a.id} is outside`);
      const others = boxes.filter((b) => b !== a && b.row === a.row);
      assert.ok(!others.some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${name}: ${a.id} overlaps`);
      const grounded = a.y + a.h === TRUCK.height || others.some((b) => b.y === a.y + a.h && a.x < b.x + b.w && b.x < a.x + a.w);
      assert.ok(grounded, `${name}: ${a.id} floats`);
    }
  }
});

test('service links and buttons point to services in the form', () => {
  const radios = [...index.matchAll(/name="servicio" value="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(radios, SERVICES);
  assert.deepEqual(Object.values(SERVICE_LINKS), SERVICES);
  assert.deepEqual([...index.matchAll(/data-servicio="([^"]+)"/g)].map((m) => m[1]), SERVICES);
});

test('quote validation: errors for invalid answers, none for valid ones', () => {
  assert.deepEqual(validateQuote(valid), {});
  const errors = validateQuote({ servicio: '', origen: ' ', destino: '', ascensor: '', fecha: '2027-02-30', nombre: '', telefono: '12', privacidad: false });
  assert.deepEqual(Object.keys(errors).sort(), ['ascensor', 'destino', 'fecha', 'nombre', 'origen', 'privacidad', 'servicio', 'telefono']);
  assert.deepEqual(validateQuote({ ...valid, servicio: 'Guardamuebles', destino: '', fecha: '' }), {});
  assert.deepEqual(Object.keys(validateQuote({ ...valid, destino: '' })), ['destino']);
});

test('index.html: the form never claims the request was received', () => {
  assert.match(index, /Hemos abierto WhatsApp: pulsa enviar para que recibamos tu solicitud/);
  assert.match(index, /Al pulsar se abre WhatsApp/);
  const text = `${index}\n${read('app.js')}`.toLowerCase();
  for (const claim of ['hemos recibido', 'solicitud recibida', 'mensaje enviado', 'solicitud enviada', 'gracias por tu solicitud']) {
    assert.ok(!text.includes(claim), claim);
  }
});

const structuredData = () => {
  const blocks = [...index.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  return JSON.parse(blocks[0][1])['@graph'];
};

test('JSON-LD parses as a MovingCompany with no aggregateRating', () => {
  const data = structuredData().find((item) => item['@type'] === 'MovingCompany');
  assert.equal(data.url, 'https://mudanzasjym.es/');
  assert.equal(data.email, EMAIL);
  assert.deepEqual(data.telephone, ['+34 680 99 46 57', '+34 650 55 91 58']);
  assert.ok(data.name && data.logo && data.address && data.areaServed);
  assert.deepEqual(data.sameAs, ['https://www.instagram.com/mudanzas_jym']);
  assert.ok(!JSON.stringify(data).includes('aggregateRating'));
  assert.ok(!index.includes('aggregateRating'));
});

test('JSON-LD questions match the visible FAQ word for word', () => {
  const visible = [...index.matchAll(/<summary><h3>(.*?)<\/h3>[\s\S]*?<div class="faq-answer">(.*?)<\/div>/g)]
    .map(([, question, answer]) => [question, [...answer.matchAll(/<p>(.*?)<\/p>/g)].map((m) => m[1]).join(' ')]);
  const questions = structuredData().find((item) => item['@type'] === 'FAQPage').mainEntity;
  assert.ok(visible.length >= 6);
  assert.deepEqual(questions.map((q) => [q.name, q.acceptedAnswer.text]), visible);
});

test('photos: every size exists, with alt text and fixed dimensions', () => {
  for (const [, set] of index.matchAll(/srcset="([^"]+)"/g)) {
    for (const entry of set.split(', ')) {
      const [path] = entry.split(' ');
      assert.ok(existsSync(new URL(path.slice(1), root)), path);
    }
  }
  for (const [tag] of index.matchAll(/<img [^>]+>/g)) {
    assert.match(tag, /\salt="[^"]+"/, tag);
    assert.match(tag, /\swidth="\d+" height="\d+"/, tag);
  }
});

test('absolute site URLs in the head, sitemap and robots.txt exist', () => {
  const text = [index, read('sitemap.xml'), read('robots.txt'), read('llms.txt')].join('\n');
  const paths = new Set([...text.matchAll(/https:\/\/mudanzasjym\.es\/([\w./-]*)/g)].map((m) => m[1]).filter(Boolean));
  assert.ok(paths.has('img/og.jpg') && paths.has('sitemap.xml'));
  for (const path of paths) assert.ok(existsSync(new URL(path, root)), path);
});

test('robots.txt lets every crawler in', () => {
  assert.match(read('robots.txt'), /^User-agent: \*$/m);
  assert.doesNotMatch(read('robots.txt'), /Disallow/);
});

test(`${EMAIL} is the only email address on the site`, () => {
  const oldDomain = ['mudanzasjym', 'com'].join('.');
  for (const file of siteFiles()) {
    const text = read(file);
    assert.ok(!text.includes(oldDomain), `${file} mentions the old domain`);
    for (const [address] of text.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) {
      assert.equal(address, EMAIL, `${file} has ${address}`);
    }
    for (const [, href] of text.matchAll(/href="mailto:([^"?]*)/g)) {
      assert.equal(href, EMAIL, `${file} mailto`);
    }
  }
});

test('the email is a mailto link in the contact card, the footer and each legal page', () => {
  const link = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
  const card = index.split('class="contact-card"')[1].split('</aside>')[0];
  const footer = index.split('<footer')[1];
  assert.ok(card.includes(link), 'contact card');
  assert.ok(footer.includes(link), 'footer');
  for (const page of legalPages) assert.ok(read(page).includes(link), page);
});

test('legal pages: the only placeholders are the legal name and the NIF', () => {
  const allowed = new Set(['[PENDIENTE: nombre legal del titular]', '[PENDIENTE: NIF]']);
  for (const page of legalPages) {
    const found = new Set(read(page).match(/\[PENDIENTE:[^\]]*\]/g) ?? []);
    assert.ok(found.size > 0, page);
    for (const item of found) assert.ok(allowed.has(item), `${page}: ${item}`);
  }
  for (const page of ['index.html', '404.html']) assert.doesNotMatch(read(page), /PENDIENTE/);
});

test('CSS uses only the brand colours', () => {
  const allowed = new Set(['#EF7B1D', '#D96810', '#FEF3E8', '#555555', '#2B2B2B', '#3D3D3D', '#FFFFFF', '#F6F6F4', '#E4E4E0', '#25D366']);
  const hex = (r, g, b) => `#${[r, g, b].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  const expand = (value) => (value.length === 4 ? `#${[...value.slice(1)].map((c) => c + c).join('')}` : value).toUpperCase();
  const css = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const colours = [
    ...[...css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(([v]) => expand(v)),
    ...[...css.matchAll(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/g)].map(([, r, g, b]) => hex(r, g, b)),
  ];
  assert.ok(colours.length > 0);
  for (const colour of colours) assert.ok(allowed.has(colour), `colour not allowed: ${colour}`);
  assert.doesNotMatch(css, /\b(hsla?|oklch|lab|lch)\(/);
  assert.doesNotMatch(css, /:\s*(?:[^;{}]*\s)?(blue|navy|purple|red|green|black|white|gray|grey)\b/i);
});

// WCAG relative luminance and contrast ratio.
const luminance = (value) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('text on orange is deep charcoal and meets WCAG AA', () => {
  assert.ok(contrast('#2B2B2B', '#EF7B1D') >= 4.5);
  const css = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const orangeRules = rules.filter(([, , body]) => /background(?:-color)?:\s*var\(--orange\)/.test(body));
  assert.ok(orangeRules.length > 0);
  for (const [, selector, body] of orangeRules) {
    const colour = body.match(/(?:^|;)\s*color:\s*([^;]+)/)?.[1].trim();
    // Rules without text (bars, icons inherit) must not set a light colour.
    if (colour) assert.equal(colour, 'var(--deep)', selector.trim());
  }
  // Elements that hold text on orange.
  for (const name of ['.btn-primary', '.bar-quote', '.final-cta']) {
    const rule = rules.find(([, selector]) => selector.trim() === name);
    assert.ok(rule, name);
    const own = rule[2].match(/(?:^|;)\s*color:\s*([^;]+)/)?.[1].trim();
    if (own) assert.equal(own, 'var(--deep)', name);
  }
  assert.match(css, /\.final-cta h2 \{[^}]*color: var\(--deep\)/);
  assert.match(css, /\.bottom-bar a \{[^}]*color: var\(--deep\)/);
});

for (const page of ['portes/index.html', 'guardamuebles/index.html']) {
  test(`${page}: canonical, one service, and the same header and footer as the home page`, () => {
    const html = read(page);
    const url = `https://mudanzasjym.es/${page.replace('index.html', '')}`;
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
    assert.ok(read('sitemap.xml').includes(`<loc>${url}</loc>`));
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    assert.equal(graph[0].provider['@id'], 'https://mudanzasjym.es/#empresa');
    const visible = [...html.matchAll(/<summary><h3>(.*?)<\/h3>[\s\S]*?<p>(.*?)<\/p>/g)].map(([, q, a]) => [q, a]);
    assert.deepEqual(graph.find((item) => item['@type'] === 'FAQPage').mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), visible);
    for (const part of ['header class="site-header"', 'footer class="site-footer"']) {
      const block = (text) => text.split(`<${part}`)[1].split(`</${part.split(' ')[0]}>`)[0];
      assert.equal(block(html), block(index).replaceAll('href="#', 'href="/#'), part);
    }
    for (const [, service] of html.matchAll(/\?servicio=(\w+)/g)) assert.ok(SERVICE_LINKS[service], service);
  });
}
