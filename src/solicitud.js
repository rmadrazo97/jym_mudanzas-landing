// The lead: its fields, the contact check, and the messages the owners receive. Pure functions.
// `marca` is the brand: MARCA in negocio.js, here or in jcargo/src/.

const SIN_DEFINIR = 'Sin definir';

const CAMPOS = {
  nombre: ['Nombre', 'Nombre de la persona.'],
  telefono: ['Teléfono', 'Teléfono tal como lo ha escrito, con prefijo si lo ha dado.'],
  email: ['Email', 'Email de la persona.'],
  servicio: ['Servicio', 'Servicio que necesita.'],
  origen: ['Origen', 'Dirección o localidad de origen.'],
  destino: ['Destino', 'Dirección o localidad de destino.'],
  fecha: ['Fecha', 'Fecha aproximada. Si ha dicho algo relativo, como "el viernes", añade la fecha concreta.'],
  accesos: ['Accesos', 'Ascensor, planta, aparcamiento y otros accesos.'],
  cosas: ['Qué hay que mover', 'Muebles, cajas o mercancía, con cantidades si las ha dado.'],
  notas: ['Notas', 'Cualquier otra cosa útil para el equipo: urgencia, dudas pendientes, hora para llamar, idioma si no es español.'],
};

export const crearHerramienta = (marca) => ({
  name: 'guardar_solicitud',
  description: `Guarda los datos de la persona para que el equipo de ${marca.empresa} la contacte. Sustituye a lo guardado antes, así que incluye todos los datos conocidos. Escribe los valores en español y deja en blanco lo que no sepas.`,
  strict: true,
  input_schema: {
    type: 'object',
    properties: {
      ...Object.fromEntries(Object.entries(CAMPOS).map(([clave, [, description]]) => [
        clave, clave === 'servicio' ? { type: 'string', enum: [...marca.servicios, SIN_DEFINIR], description } : { type: 'string', description },
      ])),
      resumen: { type: 'string', description: 'Resumen de la solicitud en una o dos frases, en español, sin el teléfono ni el email.' },
      cerrada: { type: 'boolean', description: 'true cuando la persona ha confirmado los datos o se despide. Si no, false.' },
    },
    required: [...Object.keys(CAMPOS), 'resumen', 'cerrada'],
    additionalProperties: false,
  },
});

export const limpiar = (valor, max = 500) => String(valor ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

// International digits without "+", or '' when it cannot be a phone. Nine digits mean Spain.
export function normalizarTelefono(valor) {
  const texto = String(valor ?? '').trim();
  let cifras = texto.replace(/\D/g, '');
  const prefijo = /^(\+|00)/.test(texto);
  if (texto.startsWith('00')) cifras = cifras.slice(2);
  if (!prefijo && /^[6-9]\d{8}$/.test(cifras)) return `34${cifras}`;
  if (!prefijo && /^34[6-9]\d{8}$/.test(cifras)) return cifras;
  return prefijo && /^[1-9]\d{8,14}$/.test(cifras) ? cifras : '';
}

export function normalizarEmail(valor) {
  const texto = String(valor ?? '').trim();
  return /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[a-z]{2,}$/i.test(texto) && texto.length <= 254 ? texto : '';
}

// Finds a contact in what the visitor typed, so a lead survives even if the assistant fails.
export function buscarContacto(texto) {
  const telefono = (String(texto).match(/(?:\+|\b)\d(?:[\s().-]{0,2}\d){8,14}\b/g) ?? []).find(normalizarTelefono);
  const email = (String(texto).match(/[^\s@<>"',;:()]+@[^\s@<>"',;:()]+\.[a-z]{2,}/gi) ?? []).find(normalizarEmail);
  return { ...(telefono && { telefono }), ...(email && { email }) };
}

export function leerSolicitud(entrada, marca) {
  const datos = Object.fromEntries(Object.keys(CAMPOS).map((clave) => [clave, limpiar(entrada[clave])]));
  if (!marca.servicios.includes(datos.servicio)) datos.servicio = SIN_DEFINIR;
  return { ...datos, resumen: limpiar(entrada.resumen) };
}

export const tieneContacto = (s) => Boolean(s && (normalizarTelefono(s.telefono) || normalizarEmail(s.email)));

// Changes only when a fact changes, so a reworded summary does not send a second email.
export const huella = (s) => JSON.stringify(Object.keys(CAMPOS).map((clave) => s[clave] ?? ''));

const enlaceWhatsApp = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

// For the visitor: opens WhatsApp with the business, with the request already written.
export function seguirPorWhatsApp(s, marca) {
  const saludo = s.nombre ? `Hola, soy ${s.nombre}.` : 'Hola.';
  return enlaceWhatsApp(marca.whatsapp, `${saludo} He hablado con el asistente de vuestra web. ${s.resumen}`.trim());
}

const escapar = (texto) => String(texto).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function crearEmail(s, dialogo, marca, { actualizada = false } = {}) {
  const { accion, sobreAccion, suave, texto: tinta, tenue } = marca.colores;
  const telefono = normalizarTelefono(s.telefono);
  const email = normalizarEmail(s.email);
  const filas = Object.entries(CAMPOS).map(([clave, [titulo]]) => [titulo, s[clave]]).filter(([, valor]) => valor);
  const ruta = [s.origen, s.destino].filter(Boolean).join(' → ');
  const subject = limpiar(`${actualizada ? 'Solicitud actualizada' : 'Nueva solicitud web'}: ${[s.nombre, s.servicio !== SIN_DEFINIR && s.servicio, ruta].filter(Boolean).join(', ') || 'contacto'}`, 180);
  const saludo = `Hola${s.nombre ? `, ${s.nombre}` : ''}. Somos ${marca.empresa}. Te escribimos por tu solicitud en la web.`;
  const acciones = [
    ...(telefono ? [['Responder por WhatsApp', enlaceWhatsApp(telefono, saludo)], ['Llamar', `tel:+${telefono}`]] : []),
    ...(email ? [['Responder por email', `mailto:${encodeURIComponent(email).replace('%40', '@')}`]] : []),
  ];
  const text = [
    s.resumen, '',
    ...filas.map(([titulo, valor]) => `${titulo}: ${valor}`), '',
    ...acciones.map(([titulo, url]) => `${titulo}: ${url}`), '',
    'Conversación', ...dialogo.map(({ de, texto }) => `${de}: ${texto}`),
  ].join('\n').trim();
  const html = `<div style="max-width:600px;font:16px/1.5 Arial,sans-serif;color:${tinta}">
${s.resumen ? `<p>${escapar(s.resumen)}</p>` : ''}
<p>${acciones.map(([titulo, url], i) => `<a href="${escapar(url)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 18px;border-radius:10px;background:${i ? suave : accion};color:${i ? tinta : sobreAccion};font-weight:bold;text-decoration:none">${titulo}</a>`).join('')}</p>
<table style="border-collapse:collapse;width:100%">${filas.map(([titulo, valor]) => `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid ${suave};color:${tenue};vertical-align:top">${titulo}</td><td style="padding:8px 0;border-top:1px solid ${suave}">${escapar(valor)}</td></tr>`).join('')}</table>
<h3>Conversación</h3>
${dialogo.map(({ de, texto }) => `<p><strong>${escapar(de)}:</strong> ${escapar(texto)}</p>`).join('\n')}
</div>`;
  return { subject, text, html, ...(email && { replyTo: email }) };
}

// Body of the approved WhatsApp template (see README). Its values cannot be empty or hold line breaks.
export function crearPlantillaWhatsApp(s, para, plantilla) {
  const contacto = [normalizarTelefono(s.telefono) && `+${normalizarTelefono(s.telefono)}`, normalizarEmail(s.email)].filter(Boolean).join(' · ');
  const valores = [s.nombre || 'Sin nombre', contacto, s.servicio, s.resumen || 'Sin detalles: mira el email'];
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: para,
    type: 'template',
    template: {
      name: plantilla,
      language: { code: 'es' },
      components: [{ type: 'body', parameters: valores.map((valor) => ({ type: 'text', text: limpiar(valor, 300) })) }],
    },
  };
}
