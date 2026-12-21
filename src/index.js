// Worker for the chat: /api/chat. Everything else is a static file from public/.

import Anthropic from '@anthropic-ai/sdk';
import { DurableObject } from 'cloudflare:workers';
import { Charla } from './conversacion.js';
import { crearPlantillaWhatsApp, limpiar } from './solicitud.js';

const REMITENTE = { email: 'web@mudanzasjym.es', name: 'Web de Mudanzas JyM' };
const GRAPH = 'https://graph.facebook.com/v26.0';

const separar = (valor) => String(valor ?? '').split(',').map((v) => v.trim()).filter(Boolean);
const json = (datos, status = 200) => Response.json(datos, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
// Without a key or an owner email the chat stays off, and the page does not show it.
const activo = (env) => Boolean(env.ANTHROPIC_API_KEY && separar(env.OWNER_EMAILS).length);

export class Conversacion extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const cliente = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL, timeout: 30_000, maxRetries: 1 });
    const numeros = separar(env.OWNER_WHATSAPP);
    const conWhatsApp = env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID && env.WHATSAPP_TEMPLATE && numeros.length;
    this.charla = new Charla(ctx.storage, {
      crear: (peticion) => cliente.beta.messages.create(peticion),
      enviarEmail: (email) => env.EMAIL.send({ from: REMITENTE, to: separar(env.OWNER_EMAILS), ...email }),
      enviarWhatsApp: conWhatsApp ? (solicitud) => this.whatsapp(numeros, solicitud) : null,
    });
  }

  async whatsapp(numeros, solicitud) {
    const { WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_TEMPLATE } = this.env;
    const respuestas = await Promise.all(numeros.map((numero) => fetch(`${GRAPH}/${WHATSAPP_PHONE_ID}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(crearPlantillaWhatsApp(solicitud, numero, WHATSAPP_TEMPLATE)),
    })));
    // One delivered alert is enough: retrying would repeat it for the owner who already has it.
    if (!respuestas.some((r) => r.ok)) throw new Error(`WhatsApp respondió ${respuestas.map((r) => r.status).join(', ')}`);
  }

  mensaje(texto, extra) {
    return this.charla.mensaje(texto, extra);
  }

  alarm() {
    return this.charla.alarma();
  }
}

async function chat(request, env) {
  if (request.method === 'GET') return json({ activo: activo(env) });
  if (request.method !== 'POST') return json({ error: 'metodo' }, 405);
  if (!activo(env)) return json({ error: 'inactivo' }, 503);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ error: 'origen' }, 403);
  const { success } = await env.LIMITE.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'local' });
  if (!success) return json({ error: 'limite' }, 429);

  const cuerpo = await request.text();
  if (cuerpo.length > 8000) return json({ error: 'largo' }, 413);
  let datos;
  try {
    datos = JSON.parse(cuerpo) ?? {};
  } catch {
    return json({ error: 'json' }, 400);
  }
  const texto = typeof datos.mensaje === 'string' ? datos.mensaje.trim() : '';
  if (!/^[0-9a-f-]{36}$/.test(datos.id) || !texto || texto.length > 1000) return json({ error: 'datos' }, 400);

  // Conversations are stored in the EU. The local runtime lacks jurisdictions, so `npm run dev` sets LOCAL.
  const espacio = env.LOCAL ? env.CONVERSACIONES : env.CONVERSACIONES.jurisdiction('eu');
  const respuesta = await espacio.get(espacio.idFromName(datos.id)).mensaje(texto, {
    lista: limpiar(datos.lista, 300),
    idioma: datos.idioma === 'en' ? 'en' : 'es',
  });
  return json(respuesta, respuesta.ocupada ? 409 : 200);
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/chat') return env.ASSETS.fetch(request);
    try {
      return await chat(request, env);
    } catch (error) {
      console.error('chat: error', error?.message);
      return json({ error: 'interno' }, 500);
    }
  },
};
