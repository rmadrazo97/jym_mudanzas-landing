// The chat server without network: a fake Claude, a fake clock and in-memory storage.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEXTOS } from '../public/chat.js';
import { Charla, ESPERA, MAX_MENSAJES, utiles } from '../src/conversacion.js';
import { MARCA as JCARGO } from '../jcargo/src/negocio.js';
import { MARCA } from '../src/negocio.js';
import { buscarContacto, crearEmail, crearHerramienta, crearPlantillaWhatsApp, leerSolicitud, normalizarEmail, normalizarTelefono } from '../src/solicitud.js';

const ana = { nombre: 'Ana', telefono: '600 123 456', email: '', servicio: 'Mudanza completa', origen: 'Pozuelo', destino: 'Chamberí', fecha: '', accesos: '', cosas: '', notas: '', resumen: 'Piso de dos habitaciones.', cerrada: false };
const dice = (text) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text }] });
const guarda = (input) => ({ stop_reason: 'tool_use', content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'tool_use', id: 't1', name: 'guardar_solicitud', input }] });

function montar(respuestas = [], extra = {}) {
  const datos = new Map();
  const m = { peticiones: [], emails: [], avisos: [], alarma: null, reloj: Date.UTC(2026, 11, 21), datos };
  const storage = {
    get: async (k) => structuredClone(datos.get(k)),
    put: async (k, v) => { datos.set(k, structuredClone(v)); },
    setAlarm: async (t) => { m.alarma = t; },
    deleteAlarm: async () => { m.alarma = null; },
    deleteAll: async () => { datos.clear(); },
  };
  m.charla = new Charla(storage, {
    marca: MARCA,
    crear: async (p) => {
      m.peticiones.push(structuredClone(p));
      const r = respuestas.shift();
      if (r instanceof Error || !r) throw r ?? new Error('sin respuesta');
      return r;
    },
    enviarEmail: async (e) => { m.emails.push(e); },
    enviarWhatsApp: async (s) => { m.avisos.push(s); },
    ahora: () => m.reloj,
    log: () => {},
    ...extra,
  });
  // Moves the clock to the alarm and runs it, as Cloudflare would.
  m.sonar = async () => { m.reloj = Math.max(m.reloj, m.alarma); m.alarma = null; await m.charla.alarma(); };
  return m;
}

test('a confirmed request reaches the owner at once, by email and WhatsApp, only once', async () => {
  const m = montar([dice('¿De dónde a dónde?'), guarda(ana), dice('¿Está bien?'), guarda({ ...ana, cerrada: true }), dice('Hecho.')]);
  await m.charla.mensaje('Me mudo', { contexto: '20 cajas' });
  await m.charla.mensaje('De Pozuelo a Chamberí, Ana, 600 123 456');
  const r = await m.charla.mensaje('Sí');
  assert.equal(r.enviada, true);
  assert.match(decodeURIComponent(r.whatsapp), /^https:\/\/wa\.me\/34680994657\?text=Hola, soy Ana\./);
  assert.equal(m.alarma, m.reloj);
  await m.sonar();
  assert.equal(m.emails.length, 1);
  assert.equal(m.avisos.length, 1);
  assert.match(m.emails[0].subject, /^Nueva solicitud web: Ana, Mudanza completa, Pozuelo → Chamberí$/);
  assert.match(m.emails[0].text, /wa\.me\/34600123456/);
  assert.match(m.emails[0].text, /Lista del camión: 20 cajas/);
  await m.sonar(); // A day later the conversation is deleted.
  assert.equal(m.emails.length, 1);
  assert.equal(m.datos.size, 0);
});

test('a visitor who leaves a phone and goes away is not lost', async () => {
  const m = montar([guarda(ana), dice('¿Qué día?')]);
  await m.charla.mensaje('Soy Ana, 600123456');
  assert.equal(m.alarma, m.reloj + ESPERA);
  await m.sonar();
  assert.equal(m.emails.length, 1);
});

test('the lead survives when Claude fails', async () => {
  const m = montar([new Error('529')]);
  const r = await m.charla.mensaje("I'm Ana, call me on +44 7700 900123", { idioma: 'en' });
  assert.equal(r.fallo, true);
  assert.match(r.respuesta, /WhatsApp at \+34 680 99 46 57/);
  await m.sonar();
  assert.match(m.emails[0].text, /447700900123/);
  assert.equal((await m.charla.storage.get('chat')).mensajes.length, 0);
});

test('nothing is sent without a contact, and the chat is deleted after a day', async () => {
  const m = montar([dice('No damos tarifas a ciegas.')]);
  await m.charla.mensaje('¿Cuánto cuesta?');
  await m.sonar();
  assert.equal(m.emails.length + m.avisos.length, 0);
  assert.equal(m.datos.size, 0);
});

test('a failed email is retried without repeating the WhatsApp alert', async () => {
  let fallos = 2;
  const emails = [];
  const m = montar([guarda({ ...ana, cerrada: true }), dice('Hecho.')], {
    enviarEmail: async (e) => { if (fallos-- > 0) throw new Error('E_DELIVERY_FAILED'); emails.push(e); },
  });
  await m.charla.mensaje('Ana, 600123456, nada más');
  await m.sonar();
  await m.sonar();
  assert.equal(emails.length, 0);
  await m.sonar();
  assert.equal(emails.length, 1);
  assert.equal(m.avisos.length, 1);
});

test('new details after the email send an update; a reworded summary does not', async () => {
  const m = montar([guarda({ ...ana, cerrada: true }), dice('Hecho.'), guarda({ ...ana, resumen: 'Otro texto.' }), dice('Vale.'), guarda({ ...ana, fecha: '15 de enero' }), dice('Apuntado.')]);
  await m.charla.mensaje('600123456');
  await m.sonar();
  await m.charla.mensaje('Gracias');
  await m.charla.alarma();
  assert.equal(m.emails.length, 1);
  await m.charla.mensaje('Será el 15 de enero');
  await m.sonar();
  assert.match(m.emails[1].subject, /^Solicitud actualizada/);
});

test('the conversation sent to Claude only ever grows', async () => {
  const m = montar([dice('Uno'), guarda(ana), dice('Dos'), dice('Tres')]);
  for (const texto of ['a', '600123456', 'c']) await m.charla.mensaje(texto);
  for (let i = 1; i < m.peticiones.length; i += 1) {
    const [antes, ahora] = [m.peticiones[i - 1], m.peticiones[i]];
    assert.deepEqual(ahora.messages.slice(0, antes.messages.length), antes.messages);
    assert.deepEqual([ahora.system, ahora.tools], [antes.system, antes.tools]);
  }
  assert.match(m.peticiones[0].messages[1].content, /21 de diciembre de 2026/);
});

test('an invalid contact is rejected so Curro asks again, and never closes the request', async () => {
  const m = montar([guarda({ ...ana, telefono: '123', cerrada: true }), dice('¿Me repites el teléfono?')]);
  const r = await m.charla.mensaje('mi teléfono es 123');
  assert.equal(m.peticiones[1].messages.at(-1).content[0].is_error, true);
  assert.equal(r.enviada, undefined);
});

test('refusals and cut replies never run tools', async () => {
  for (const stop_reason of ['refusal', 'max_tokens']) {
    const m = montar([{ ...guarda({ ...ana, cerrada: true }), stop_reason }]);
    assert.equal((await m.charla.mensaje('hola')).fallo, true);
    assert.equal((await m.charla.storage.get('chat')).solicitud, null);
  }
  const b = [{ type: 'thinking' }, { type: 'text', text: 'a' }, { type: 'tool_use' }, { type: 'fallback' }, { type: 'text', text: 'b' }];
  assert.deepEqual(utiles(b).map((x) => x.type), ['text', 'fallback', 'text']);
});

test('one reply at a time, and a limit of messages per chat', async () => {
  const m = montar(Array.from({ length: MAX_MENSAJES }, () => dice('ok')));
  const [, segunda] = await Promise.all([m.charla.mensaje('a'), m.charla.mensaje('b')]);
  assert.deepEqual(segunda, { ocupada: true });
  for (let i = 1; i < MAX_MENSAJES; i += 1) await m.charla.mensaje('x');
  assert.equal((await m.charla.mensaje('x')).fallo, true);
  assert.equal(m.peticiones.length, MAX_MENSAJES);
});

test('phones and emails', () => {
  assert.equal(normalizarTelefono('600 12 34 56'), '34600123456');
  assert.equal(normalizarTelefono('+34 600-123-456'), '34600123456');
  assert.equal(normalizarTelefono('0044 7700 900123'), '447700900123');
  for (const malo of ['', '123', '28224', '15/01/2027', '512345678']) assert.equal(normalizarTelefono(malo), '', malo);
  assert.equal(normalizarEmail('ana@example.com'), 'ana@example.com');
  for (const malo of ['ana', 'ana@x', 'a b@example.com', 'a@example.com,b@example.com']) assert.equal(normalizarEmail(malo), '', malo);
  assert.deepEqual(buscarContacto('Llámame al 600.123.456 o ana@example.com. CP 28224, el 15/01/2027'), { telefono: '600.123.456', email: 'ana@example.com' });
  assert.deepEqual(buscarContacto('Del 28224 al 28010 el 15-01-2027'), {});
});

test('what a visitor types cannot inject HTML, headers or template line breaks', () => {
  const s = leerSolicitud({ ...ana, nombre: 'Ana\r\nBcc: x', resumen: '<img src=x onerror=1>\n\nHola' }, MARCA);
  const email = crearEmail(s, [{ de: 'Cliente', texto: '<script>1</script>' }], MARCA);
  assert.doesNotMatch(email.html, /<(script|img)/);
  assert.doesNotMatch(email.subject, /[\r\n]/);
  const { template } = crearPlantillaWhatsApp({ ...s, resumen: '' }, '34600000000', 'aviso');
  for (const { text } of template.components[0].parameters) assert.match(text, /^\S[^\n]*$/);
});

test('the tool schema is strict and complete', () => {
  for (const marca of [MARCA, JCARGO]) {
    const { strict, input_schema: { properties, required, additionalProperties } } = crearHerramienta(marca);
    assert.equal(strict, true);
    assert.equal(additionalProperties, false);
    assert.deepEqual(required, Object.keys(properties));
  }
});

test('Curro speaks Spanish and English, says he is an AI and knows the facts of the page', () => {
  assert.deepEqual(Object.keys(TEXTOS.en), Object.keys(TEXTOS.es));
  assert.match(TEXTOS.es.aviso[0], /inteligencia artificial/);
  assert.match(TEXTOS.en.aviso[0], /\bAI\b/);
  const index = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  for (const dato of ['680 99 46 57', '650 55 91 58', 'contacto@mudanzasjym.es', 'C. Portugal, 3, 28224 Pozuelo de Alarcón', '43 reseñas']) {
    assert.ok(MARCA.instrucciones.includes(dato) && index.includes(dato), dato);
  }
});

test('each brand answers, emails and links as itself', async () => {
  const m = montar([guarda({ ...ana, servicio: 'Elevador exterior', cerrada: true }), dice('Hecho.')], { marca: JCARGO });
  const r = await m.charla.mensaje('Soy Ana, 600123456', { contexto: 'Madrid → Sevilla' });
  assert.match(r.whatsapp, /^https:\/\/wa\.me\/34613511482\?/);
  await m.sonar();
  const [email] = m.emails;
  assert.match(email.subject, /Ana, Elevador exterior/);
  assert.match(email.text, /Ruta elegida en la web: Madrid → Sevilla/);
  assert.match(email.text, /Jota: Hecho\./);
  assert.match(decodeURIComponent(email.text), /Somos JCARGO/);
  assert.doesNotMatch(JSON.stringify([m.peticiones, email]), /jym|curro|680 ?99|EF7B1D/i);
  assert.doesNotMatch(JSON.stringify(MARCA), /jcargo|jota|613 ?51/i);
});
