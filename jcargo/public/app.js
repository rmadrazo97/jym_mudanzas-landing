// JCARGO: the route map in the hero and the quote form.

export const WHATSAPP = '34613511482';
const limpio = (texto) => String(texto ?? '').replace(/\s+/g, ' ').trim();

export function validar({ origen, destino }) {
  const errores = {};
  if (!limpio(origen)) errores.origen = 'Indica desde dónde sales.';
  if (!limpio(destino)) errores.destino = 'Indica adónde vas.';
  return errores;
}

export function crearMensaje(datos) {
  const fecha = /^(\d{4})-(\d\d)-(\d\d)$/.exec(datos.fecha ?? '');
  return [
    'Hola JCARGO, quiero pedir un presupuesto:',
    `- Servicio: ${limpio(datos.servicio)}`,
    `- Origen: ${limpio(datos.origen)}`,
    `- Destino: ${limpio(datos.destino)}`,
    `- Fecha aproximada: ${fecha ? `${fecha[3]}/${fecha[2]}/${fecha[1]}` : 'por concretar'}`,
    limpio(datos.accesos) && `- Planta y ascensor: ${limpio(datos.accesos)}`,
    limpio(datos.detalles) && `- Qué llevo: ${limpio(datos.detalles)}`,
  ].filter(Boolean).join('\n');
}

export const crearEnlace = (datos) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(crearMensaje(datos))}`;

// What the sign says for each destination.
export function describirRuta({ valor, nombre, km }) {
  if (valor === 'madrid') return { km: 'Mudanzas y portes locales', origen: 'Madrid', destino: 'Madrid' };
  if (valor === 'otra') return { km: 'Dinos cuál y miramos la ruta', origen: 'Madrid', destino: '' };
  if (valor === 'europa') return { km: 'Cuéntanos el país y vemos las opciones', origen: 'Madrid', destino: '' };
  return { km: `Unos ${km} km por carretera`, origen: 'Madrid', destino: nombre };
}

// The route as Jota, the chat assistant, hears it.
export function resumirRuta({ valor, nombre, km, via }, alReves = false) {
  if (valor === 'madrid') return 'Dentro de Madrid';
  const extremos = ['Madrid', valor === 'otra' ? 'otra ciudad de España' : nombre];
  if (alReves) extremos.reverse();
  const ruta = extremos.join(' → ');
  return `${ruta[0].toUpperCase()}${ruta.slice(1)}${km ? `, unos ${km} km por la ${via}` : ''}`;
}

const $ = (selector) => document.querySelector(selector);

function montarRuta() {
  const lista = $('#ruta-destino');
  const girar = $('#ruta-girar');
  const camion = $('.camion');
  const dibujo = $('.camion-dibujo');
  const viaje = $('.viaje');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let alReves = false;
  let turno = 0;

  const actual = () => {
    const opcion = lista.selectedOptions[0];
    const ruta = describirRuta({ valor: opcion.value, nombre: opcion.textContent, km: Number(opcion.dataset.km) });
    return { valor: opcion.value, nombre: opcion.textContent, km: Number(opcion.dataset.km), via: opcion.dataset.via, origen: ruta.origen, destino: ruta.destino };
  };

  const colocar = (via, largo, t) => {
    const donde = (alReves ? 1 - t : t) * largo;
    const { x, y } = via.getPointAtLength(donde);
    const cerca = via.getPointAtLength(Math.min(largo, Math.max(0, donde + (alReves ? -4 : 4))));
    camion.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    if (Math.abs(cerca.x - x) > 0.6) dibujo.setAttribute('transform', cerca.x < x ? 'scale(-1 1)' : 'scale(1 1)');
    viaje.style.strokeDashoffset = alReves ? -largo * (1 - t) : largo * (1 - t);
  };

  const viajar = ({ animado = true } = {}) => {
    const ruta = actual();
    turno += 1;
    const mio = turno;
    const via = $(`#ruta-${ruta.valor === 'otra' ? 'madrid' : ruta.valor}`);
    const largo = via.getTotalLength();
    viaje.setAttribute('d', via.getAttribute('d'));
    viaje.style.strokeDasharray = largo;
    document.querySelectorAll('[data-ciudad]').forEach((c) => c.classList.toggle('es-destino', c.dataset.ciudad === ruta.valor));
    $('#ruta-via').textContent = ruta.via ?? '';
    $('#ruta-via').hidden = !ruta.via;
    $('#ruta-etiqueta').textContent = alReves ? '¿Desde dónde vienes a Madrid?' : '¿Adónde te mudas?';
    lista.querySelector('optgroup').label = alReves ? 'Hacia Madrid desde' : 'Desde Madrid a';
    const texto = (parte) => { $('#ruta-km').textContent = ruta.km ? `Unos ${Math.round((ruta.km * parte) / 5) * 5} km por carretera` : describirRuta(ruta).km; };
    if (!animado || quieto.matches) {
      colocar(via, largo, 1);
      texto(1);
      return;
    }
    const dura = Math.min(2600, 1000 + largo * 2.2);
    let inicio;
    const paso = (ahora) => {
      if (mio !== turno) return;
      inicio ??= ahora;
      const p = Math.min(1, (ahora - inicio) / dura);
      const t = p < 0.5 ? 2 * p * p : 1 - ((-2 * p + 2) ** 2) / 2;
      colocar(via, largo, t);
      texto(t);
      if (p < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };

  const anunciar = () => {
    const r = actual();
    $('#ruta-anuncio').textContent = [r.via, describirRuta(r).km].filter(Boolean).join('. ');
    $('#formulario').dataset.ruta = resumirRuta(r, alReves);
  };
  lista.addEventListener('change', () => { viajar(); anunciar(); });
  girar.hidden = false;
  girar.addEventListener('click', () => {
    alReves = !alReves;
    girar.setAttribute('aria-pressed', String(alReves));
    viajar();
    anunciar();
  });
  document.querySelectorAll('[data-ciudad]').forEach((ciudad) => ciudad.addEventListener('click', () => {
    lista.value = ciudad.dataset.ciudad;
    viajar();
    anunciar();
  }));
  $('#ruta-pedir').addEventListener('click', () => {
    const { origen, destino } = actual();
    const form = $('#formulario');
    form.elements.origen.value = alReves ? destino : origen;
    form.elements.destino.value = alReves ? origen : destino;
  });
  viajar();
}

function montarFormulario() {
  const form = $('#formulario');
  const boton = form.querySelector('[type=submit]');
  const estado = $('#estado');
  boton.disabled = false;
  const hoy = new Date();
  form.elements.fecha.min = [hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

  const mostrar = (nombre, error = '') => {
    form.elements[nombre].setAttribute('aria-invalid', String(Boolean(error)));
    $(`#${nombre}-error`).textContent = error;
  };
  for (const nombre of ['origen', 'destino']) form.elements[nombre].addEventListener('input', () => mostrar(nombre));

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(form));
    const errores = validar(datos);
    mostrar('origen', errores.origen);
    mostrar('destino', errores.destino);
    const [primero] = Object.keys(errores);
    if (primero) {
      form.elements[primero].focus();
      return;
    }
    const url = crearEnlace(datos);
    window.open(url, '_blank', 'noopener');
    const enlace = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener', textContent: 'Abrir WhatsApp otra vez' });
    estado.replaceChildren('Falta un paso: envía el mensaje desde WhatsApp. ', enlace);
  });

  document.querySelectorAll('[data-servicio]').forEach((enlace) => {
    enlace.addEventListener('click', () => { form.elements.servicio.value = enlace.dataset.servicio; });
  });
}

function montarAlDesplazar() {
  const ver = (elemento, accion, margen = '0px') => elemento && new IntersectionObserver(([e]) => accion(e.isIntersecting), { rootMargin: margen }).observe(elemento);
  const clases = document.body.classList;
  ver($('.cartel'), (visible) => clases.toggle('ve-cartel', visible));
  ver($('#formulario'), (visible) => clases.toggle('ve-formulario', visible));
  ver($('.pie'), (visible) => clases.toggle('ve-pie', visible));
  ver($('.fachada'), (visible) => $('.fachada').classList.toggle('en-marcha', visible));
}

if (typeof document !== 'undefined' && $('#formulario')) {
  for (const montar of [montarFormulario, montarRuta, montarAlDesplazar]) {
    try { montar(); } catch (error) { console.error(error); }
  }
  // Jota appears only where the chat server is switched on.
  addEventListener('load', async () => {
    try {
      const { activo } = await (await fetch('/api/chat')).json();
      if (activo) (await import('./chat.js')).montarChat();
    } catch { /* No chat: the form, the phone and WhatsApp still work. */ }
  });
}
