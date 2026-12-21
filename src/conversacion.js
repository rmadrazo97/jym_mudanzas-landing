// One conversation: talks to Claude, stores the lead and tells the owners. The Durable Object in
// servidor.js supplies the storage and the senders, so the tests can run all of this without network.

import {
  buscarContacto, crearEmail, crearHerramienta, huella, leerSolicitud, normalizarEmail, normalizarTelefono, seguirPorWhatsApp, tieneContacto,
} from './solicitud.js';

const MINUTO = 60_000;
const DIA = 1440 * MINUTO;
export const ESPERA = 10 * MINUTO; // silence that counts as the end of the chat
export const MAX_MENSAJES = 40;
const MAX_PASOS = 4;

const FALLO = {
  es: (telefono) => `Ahora mismo no puedo contestarte. Llámanos o escríbenos por WhatsApp al ${telefono} y te atendemos.`,
  en: (telefono) => `I can't answer right now. Call us or message us on WhatsApp at +34 ${telefono} and we'll help you.`,
};
const LLENO = {
  es: (telefono) => `Hemos hablado mucho y prefiero que sigas con una persona. Llámanos o escríbenos por WhatsApp al ${telefono}.`,
  en: (telefono) => `We've talked a lot, so it's best to continue with a person. Call us or message us on WhatsApp at +34 ${telefono}.`,
};

const VACIO = { mensajes: [], dialogo: [], solicitud: null, cerrada: false, ultima: 0, turnos: 0 };

// After a mid-reply switch to a fallback model, the declined model's reasoning and tool calls are not sent back or run.
export function utiles(content) {
  const corte = content.findLastIndex((b) => b.type === 'fallback');
  return content.filter((b, i) => i >= corte || b.type === 'text' || b.type === 'fallback');
}

const hoy = (ahora) => new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', timeZone: 'Europe/Madrid' }).format(ahora);

export class Charla {
  constructor(storage, { marca, crear, enviarEmail, enviarWhatsApp = null, ahora = Date.now, log = console.error }) {
    this.herramienta = crearHerramienta(marca);
    Object.assign(this, { storage, marca, crear, enviarEmail, enviarWhatsApp, ahora, log, ocupada: false });
  }

  async mensaje(texto, { contexto = '', idioma = 'es' } = {}) {
    if (this.ocupada) return { ocupada: true };
    this.ocupada = true;
    try {
      return await this.turno(texto, contexto, idioma);
    } finally {
      this.ocupada = false;
    }
  }

  async turno(texto, contexto, idioma) {
    const { titulo, etiqueta } = this.marca.contexto;
    const chat = { ...structuredClone(VACIO), ...(await this.storage.get('chat')) };
    if (chat.turnos >= MAX_MENSAJES) return { respuesta: LLENO[idioma](this.marca.telefono), fallo: true };

    chat.turnos += 1;
    chat.ultima = this.ahora();
    chat.cerrada = false;
    if (contexto && !chat.dialogo.length) chat.dialogo.push({ de: titulo, texto: contexto });
    chat.dialogo.push({ de: 'Cliente', texto });
    const contacto = buscarContacto(texto);
    if (contacto.telefono || contacto.email) chat.solicitud = { ...leerSolicitud(chat.solicitud ?? {}, this.marca), ...contacto };
    // Saved before calling the model: from here on, an outage cannot lose the lead.
    await this.guardar(chat);

    const nuevos = [{
      role: 'user',
      content: [...(contexto && !chat.mensajes.length ? [{ type: 'text', text: `<${etiqueta}>${contexto}</${etiqueta}>` }] : []), { type: 'text', text: texto }],
    }];
    if (!chat.mensajes.length) nuevos.push({ role: 'system', content: `Hoy es ${hoy(this.ahora())}.` });

    const fallo = FALLO[idioma](this.marca.telefono);
    let respuesta = '';
    try {
      respuesta = await this.conversar(chat, nuevos);
    } catch (error) {
      this.log('chat: fallo del modelo', error?.status ?? error?.name, error?.message);
    }
    if (respuesta) chat.mensajes.push(...nuevos);
    chat.dialogo.push({ de: this.marca.asistente, texto: respuesta || fallo });
    await this.guardar(chat);
    const enviada = chat.cerrada && tieneContacto(chat.solicitud);
    return {
      respuesta: respuesta || fallo,
      ...(!respuesta && { fallo: true }),
      ...(enviada && { enviada, whatsapp: seguirPorWhatsApp(chat.solicitud, this.marca) }),
    };
  }

  // Appends to `nuevos` only: Claude rejects a conversation whose earlier messages were edited.
  async conversar(chat, nuevos) {
    let repetida = false;
    for (let paso = 0; paso < MAX_PASOS; paso += 1) {
      const r = await this.crear({
        model: 'claude-opus-5-6',
        max_tokens: 4000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'low' },
        cache_control: { type: 'ephemeral' },
        system: this.marca.instrucciones,
        tools: [this.herramienta],
        messages: [...chat.mensajes, ...nuevos],
      });
      if (r.stop_reason === 'schema_enforcement_failed' && !repetida) {
        repetida = true;
        continue;
      }
      if (!['end_turn', 'tool_use'].includes(r.stop_reason)) throw new Error(`stop_reason ${r.stop_reason}`);
      const content = utiles(r.content);
      nuevos.push({ role: 'assistant', content });
      if (r.stop_reason === 'end_turn') return content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
      nuevos.push({
        role: 'user',
        content: content.filter((b) => b.type === 'tool_use').map((b) => ({ type: 'tool_result', tool_use_id: b.id, ...this.anotar(chat, b) })),
      });
    }
    throw new Error('demasiados pasos');
  }

  anotar(chat, { name, input }) {
    if (name !== this.herramienta.name) return { is_error: true, content: 'Esa herramienta no existe.' };
    const nueva = leerSolicitud(input, this.marca);
    // A contact found earlier is kept if the assistant leaves it out or copies it badly.
    if (!normalizarTelefono(nueva.telefono) && normalizarTelefono(chat.solicitud?.telefono)) nueva.telefono = chat.solicitud.telefono;
    if (!normalizarEmail(nueva.email) && normalizarEmail(chat.solicitud?.email)) nueva.email = chat.solicitud.email;
    chat.solicitud = nueva;
    if (!tieneContacto(nueva)) {
      return { is_error: true, content: 'Guardado, pero falta un teléfono o un email válido: el equipo aún no puede contactar. Pídelo o confirma si está bien escrito.' };
    }
    chat.cerrada = input.cerrada === true;
    return { content: chat.cerrada ? 'Guardado. El equipo recibe la solicitud ahora.' : 'Guardado.' };
  }

  async guardar(chat) {
    await this.storage.put('chat', chat);
    await this.programar();
  }

  async pendientes(chat) {
    const envio = { email: '', whatsapp: false, intentos: 0, reintento: 0, ...(await this.storage.get('envio')) };
    const lista = tieneContacto(chat.solicitud);
    return {
      envio,
      email: lista && envio.email !== huella(chat.solicitud),
      whatsapp: Boolean(lista && this.enviarWhatsApp && !envio.whatsapp),
    };
  }

  // When there is something to send: when the chat ends, or at the next retry. Otherwise: when it is deleted.
  async programar() {
    const chat = await this.storage.get('chat');
    const { envio, email, whatsapp } = await this.pendientes(chat);
    const fin = chat.cerrada ? chat.ultima : chat.ultima + ESPERA;
    await this.storage.setAlarm(email || whatsapp ? Math.max(fin, envio.reintento, this.ahora()) : chat.ultima + DIA);
  }

  async alarma() {
    const chat = await this.storage.get('chat');
    if (!chat) return;
    const { envio, email, whatsapp } = await this.pendientes(chat);
    const edad = this.ahora() - chat.ultima;
    if (edad >= 7 * DIA || (edad >= DIA && !email && !whatsapp)) {
      await this.storage.deleteAlarm();
      await this.storage.deleteAll();
      return;
    }
    if ((email || whatsapp) && (chat.cerrada || edad >= ESPERA)) {
      const intentar = async (nombre, enviar, anotar) => {
        try {
          await enviar();
          anotar();
          await this.storage.put('envio', envio);
          return true;
        } catch (error) {
          this.log(`chat: fallo al enviar ${nombre}`, error?.code ?? '', error?.message);
          return false;
        }
      };
      const hechos = [
        !email || await intentar('el email', () => this.enviarEmail(crearEmail(chat.solicitud, chat.dialogo, this.marca, { actualizada: Boolean(envio.email) })), () => { envio.email = huella(chat.solicitud); }),
        !whatsapp || await intentar('el WhatsApp', () => this.enviarWhatsApp(chat.solicitud), () => { envio.whatsapp = true; }),
      ];
      const bien = hechos.every(Boolean);
      envio.intentos = bien ? 0 : envio.intentos + 1;
      envio.reintento = bien ? 0 : this.ahora() + Math.min(60, 2 ** envio.intentos) * MINUTO;
      await this.storage.put('envio', envio);
    }
    await this.programar();
  }
}
