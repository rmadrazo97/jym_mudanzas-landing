// Content checks for the landing page, legal pages and quote form. No dependencies.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { buildWhatsAppMessage, buildWhatsAppUrl, validateQuote } from '../public/app.js';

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
  const order = ['inicio', 'ventajas', 'sin-sorpresas', 'servicios', 'como-trabajamos', 'presupuesto', 'opiniones', 'preguntas-frecuentes', 'empezamos'];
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

test('JSON-LD parses as a MovingCompany with no aggregateRating', () => {
  const blocks = [...index.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  const data = JSON.parse(blocks[0][1]);
  assert.equal(data['@type'], 'MovingCompany');
  assert.equal(data.url, 'https://mudanzasjym.es/');
  assert.equal(data.email, EMAIL);
  assert.deepEqual(data.telephone, ['+34 680 99 46 57', '+34 650 55 91 58']);
  assert.ok(data.name && data.logo && data.address && data.areaServed);
  assert.deepEqual(data.sameAs, ['https://www.instagram.com/mudanzas_jym']);
  assert.ok(!JSON.stringify(data).includes('aggregateRating'));
  assert.ok(!index.includes('aggregateRating'));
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
  for (const name of ['.btn-primary', '.hero-badge', '.step-number', '.contact-icon', '.bar-quote']) {
    const rule = rules.find(([, selector]) => selector.trim() === name);
    assert.ok(rule, name);
    const own = rule[2].match(/(?:^|;)\s*color:\s*([^;]+)/)?.[1].trim();
    if (own) assert.equal(own, 'var(--deep)', name);
  }
  assert.match(css, /\.final-cta h2 \{[^}]*color: var\(--deep\)/);
  assert.match(css, /\.bottom-bar a \{[^}]*color: var\(--deep\)/);
});
