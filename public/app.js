// Transportes J&M: quote form, menu, header state and motion. No dependencies.
// The pure functions are exported so the tests can import them.

import { describeLoad, setupTruck } from './camion.js';

export const WHATSAPP_NUMBER = '34680994657';

export const SERVICES = [
  'Mudanza completa',
  'Porte / muebles sueltos',
  'Transporte de mercancías',
  'Guardamuebles',
];

// Ads and links can open the page with a service already chosen: /?servicio=portes
export const SERVICE_LINKS = {
  mudanza: 'Mudanza completa',
  portes: 'Porte / muebles sueltos',
  mercancias: 'Transporte de mercancías',
  guardamuebles: 'Guardamuebles',
};

export const LIFTS = ['Sí, en ambos', 'Solo en uno', 'No hay ascensor'];

// Field order matches the form, so the first error gets focus.
export const FIELDS = ['servicio', 'origen', 'destino', 'ascensor', 'fecha', 'nombre', 'telefono', 'privacidad'];

const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

export function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean(iso));
  if (!match) return '';
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(+y, +m - 1, +d));
  if (date.getUTCMonth() !== +m - 1 || date.getUTCDate() !== +d) return '';
  return `${d}/${m}/${y}`;
}

export function validateQuote(data) {
  const errors = {};
  if (!SERVICES.includes(data.servicio)) errors.servicio = 'Elige qué necesitas.';
  if (!clean(data.origen)) errors.origen = 'Indica desde dónde empieza el servicio.';
  if (data.servicio !== 'Guardamuebles' && !clean(data.destino)) errors.destino = 'Indica el destino.';
  if (!LIFTS.includes(data.ascensor)) errors.ascensor = 'Dinos si hay ascensor.';
  if (clean(data.fecha) && !formatDate(data.fecha)) errors.fecha = 'Escribe una fecha válida o déjala en blanco.';
  if (!clean(data.nombre)) errors.nombre = 'Escribe tu nombre.';
  const phone = clean(data.telefono).replace(/[\s().-]/g, '');
  if (!/^\+?\d{9,15}$/.test(phone)) errors.telefono = 'Escribe un teléfono válido, por ejemplo 600 123 456.';
  if (!data.privacidad) errors.privacidad = 'Para continuar, acepta la Política de Privacidad.';
  return errors;
}

export function buildWhatsAppMessage(data) {
  const lines = [
    'Hola, Transportes J&M. Quiero pedir un presupuesto:',
    `- Servicio: ${clean(data.servicio)}`,
    ...(clean(data.lista) ? [`- Lista: ${clean(data.lista)}`] : []),
    `- Origen: ${clean(data.origen)}`,
    `- Destino: ${clean(data.destino) || 'Sin destino (guardamuebles)'}`,
    `- Ascensor: ${clean(data.ascensor)}`,
    `- Fecha aproximada: ${formatDate(data.fecha) || 'Sin fecha concreta'}`,
    `- Nombre: ${clean(data.nombre)}`,
    `- Teléfono: ${clean(data.telefono)}`,
    'Si hace falta, os mando fotos o vídeo por aquí.',
  ];
  return lines.join('\n');
}

export function buildWhatsAppUrl(data) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppMessage(data))}`;
}

// ---------- Browser only ----------

function readForm(form) {
  const el = form.elements;
  return {
    servicio: el.servicio.value,
    origen: el.origen.value,
    destino: el.destino.value,
    ascensor: el.ascensor.value,
    fecha: el.fecha.value,
    nombre: el.nombre.value,
    telefono: el.telefono.value,
    privacidad: el.privacidad.checked,
    lista: form.dataset.lista,
  };
}

function setupForm() {
  const form = document.getElementById('form-presupuesto');
  if (!form) return;
  const submit = form.querySelector('[type="submit"]');
  const status = document.getElementById('form-estado');
  const reopen = document.getElementById('form-reabrir');
  form.noValidate = true;
  submit.disabled = false;

  const control = (name) => form.querySelector(`[data-field="${name}"]`);
  const focusTarget = (name) => (['servicio', 'ascensor'].includes(name) ? form.querySelector(`input[name="${name}"]`) : control(name));

  const showError = (name, message) => {
    const box = document.getElementById(`error-${name}`);
    const target = control(name);
    if (!box || !target) return;
    box.textContent = message || '';
    box.hidden = !message;
    if (message) target.setAttribute('aria-invalid', 'true');
    else target.removeAttribute('aria-invalid');
  };

  const showAll = (errors) => FIELDS.forEach((name) => showError(name, errors[name]));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = readForm(form);
    const errors = validateQuote(data);
    showAll(errors);
    const first = FIELDS.find((name) => errors[name]);
    if (first) {
      status.hidden = true;
      focusTarget(first)?.focus();
      return;
    }
    const url = buildWhatsAppUrl(data);
    reopen.href = url;
    status.hidden = false;
    window.open(url, '_blank', 'noopener');
    status.focus();
  });

  // Once a field shows an error, re-check it as the customer fixes it.
  const recheck = () => {
    const errors = validateQuote(readForm(form));
    FIELDS.forEach((name) => {
      if (control(name)?.getAttribute('aria-invalid') === 'true') showError(name, errors[name]);
    });
  };
  form.addEventListener('input', recheck);
  form.addEventListener('change', recheck);

  // Service links and ?servicio= choose the service in the form.
  const choose = (service) => {
    form.elements.servicio.value = service;
    recheck();
  };
  document.querySelectorAll('[data-servicio]').forEach((link) => {
    link.addEventListener('click', () => choose(link.dataset.servicio));
  });
  const wanted = SERVICE_LINKS[new URLSearchParams(window.location.search).get('servicio')];
  if (wanted) choose(wanted);

  // The truck's list travels with the request.
  const summary = document.getElementById('form-lista');
  setupTruck({
    onChange: (ids) => {
      const text = describeLoad(ids);
      form.dataset.lista = text;
      summary.hidden = !text;
      document.getElementById('form-lista-texto').textContent = text;
    },
  });

  // The mobile bottom bar steps aside while a field has focus.
  form.addEventListener('focusin', () => document.body.classList.add('form-focus'));
  form.addEventListener('focusout', () => document.body.classList.remove('form-focus'));
}

function setupMenu() {
  const header = document.querySelector('.site-header');
  const button = document.getElementById('menu-boton');
  if (!header || !button) return;
  button.hidden = false;
  const set = (open) => {
    header.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'));
  header.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('menu-open')) {
      set(false);
      button.focus();
    }
  });
}

function setupScroll() {
  const header = document.querySelector('.site-header');
  const watch = (element, name, options) => {
    if (!element) return;
    new IntersectionObserver(([entry]) => {
      document.body.classList.toggle(name, entry.isIntersecting);
    }, options).observe(element);
  };
  // The bottom bar waits until the hero buttons are gone, and leaves for the form and the footer.
  watch(document.querySelector('.hero .actions'), 'hero-visible');
  watch(document.querySelector('.form-submit'), 'submit-visible');
  watch(document.querySelector('.site-footer'), 'footer-visible');
  watch(document.querySelector('.load-grid'), 'load-visible', { rootMargin: '-40% 0px -40% 0px' });

  let queued = false;
  const update = () => {
    queued = false;
    header?.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

// Photos open like the roller door of a truck, once.
function setupReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  // Only cover what is below the fold, so nothing visible blinks.
  document.querySelectorAll('[data-reveal]').forEach((item) => {
    if (item.getBoundingClientRect().top > window.innerHeight) {
      item.classList.add('reveal-pending');
      observer.observe(item);
    }
  });
}

if (typeof document !== 'undefined') {
  const run = (fn) => {
    try { fn(); } catch (error) { console.error(error); }
  };
  run(setupForm);
  run(setupMenu);
  run(setupScroll);
  run(setupReveal);
  // Curro appears only where the chat server is switched on.
  window.addEventListener('load', async () => {
    try {
      const { activo } = await (await fetch('/api/chat')).json();
      if (activo) (await import('./chat.js')).setupChat();
    } catch { /* No chat: the form, the phone and WhatsApp still work. */ }
  });
}
