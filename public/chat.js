// The chat with Curro. app.js loads it only when /api/chat says the assistant is active.

import { dibujarCurro, estado } from './curro.js';

export const TEXTOS = {
  es: {
    globo: '¿Te echo una mano con la mudanza?',
    abrir: 'Hablar con Curro, asistente de mudanzas con IA',
    subtitulo: 'Mozo virtual con IA de Mudanzas JyM',
    otro: ['English', 'en'],
    cerrar: 'Cerrar el chat',
    conversacion: 'Conversación con Curro',
    hola: '¡Buenas! Soy Curro, el mozo virtual de JyM. No me canso ni con un quinto sin ascensor. ¿Qué movemos?',
    opciones: ['Me mudo de casa', 'Tengo que mover un mueble', 'Necesito guardar mis cosas'],
    lista: 'Ya he visto lo que has cargado en el camión. Lo tengo apuntado.',
    escribe: 'Escribe tu mensaje',
    enviar: 'Enviar',
    pensando: 'Curro está escribiendo',
    aviso: ['Hablas con una inteligencia artificial. Usamos lo que escribas para preparar tu presupuesto. ', 'Privacidad'],
    enviada: 'Solicitud enviada al equipo.',
    whatsapp: 'Seguir por WhatsApp',
    fallo: 'No me ha llegado tu mensaje. Prueba otra vez, o llámanos al 680 99 46 57.',
    limite: 'Dame un minuto para recuperar el aliento y vuelve a escribirme.',
    reintentar: 'Reintentar',
    llamar: 'Llamar',
  },
  en: {
    globo: 'Need a hand with your move?',
    abrir: 'Talk to Curro, the AI moving assistant',
    subtitulo: 'Virtual AI mover at Mudanzas JyM',
    otro: ['Español', 'es'],
    cerrar: 'Close the chat',
    conversacion: 'Conversation with Curro',
    hola: "Hi! I'm Curro, JyM's virtual mover. Fifth floor with no lift? I never get tired. What are we moving?",
    opciones: ["I'm moving house", 'I need to move some furniture', 'I need storage'],
    lista: "I've seen what you loaded onto the truck. It's on my list.",
    escribe: 'Write your message',
    enviar: 'Send',
    pensando: 'Curro is typing',
    aviso: ["You're talking to an AI. We use what you write to prepare your quote. ", 'Privacy (in Spanish)'],
    enviada: 'Request sent to the team.',
    whatsapp: 'Continue on WhatsApp',
    fallo: "Your message didn't reach me. Try again, or call us on +34 680 99 46 57.",
    limite: 'Give me a minute to catch my breath, then write to me again.',
    reintentar: 'Try again',
    llamar: 'Call',
  },
};

const CLAVE = 'curro';
const nueva = (idioma) => ({ id: crypto.randomUUID(), idioma, mensajes: [] });

function recordar() {
  try {
    const guardada = JSON.parse(sessionStorage.getItem(CLAVE));
    if (guardada?.id && TEXTOS[guardada.idioma] && Array.isArray(guardada.mensajes)) return guardada;
  } catch { /* Private mode or old data: start again. */ }
  return nueva(document.documentElement.lang === 'en' ? 'en' : 'es');
}

const crear = (etiqueta, props = {}, ...hijos) => {
  const nodo = Object.assign(document.createElement(etiqueta), props);
  nodo.append(...hijos);
  return nodo;
};

const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esperar = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export function setupChat() {
  let charla = recordar();
  let ocupado = false;
  let turno = 0;
  const t = () => TEXTOS[charla.idioma];
  const guardar = () => {
    try { sessionStorage.setItem(CLAVE, JSON.stringify(charla)); } catch { /* The chat works without it. */ }
  };

  // ---------- Elements ----------
  const globo = crear('span', { className: 'chat-globo is-oculto' });
  const boton = crear('button', { type: 'button', className: 'chat-boton' }, globo);
  boton.setAttribute('aria-haspopup', 'dialog');
  boton.insertAdjacentHTML('beforeend', dibujarCurro());

  const chat = crear('dialog', { className: 'chat' });
  chat.setAttribute('aria-labelledby', 'chat-titulo');
  chat.innerHTML = `<div class="chat-cabecera">${dibujarCurro()}
<div class="chat-nombre"><h2 id="chat-titulo">Curro</h2><p></p></div>
<div class="chat-controles"><button type="button" class="chat-idioma"></button><button type="button" class="chat-cerrar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button></div></div>
<div class="chat-mensajes" role="log" tabindex="0"></div>
<div class="chat-opciones"></div>
<form class="chat-formulario"><textarea rows="1" maxlength="1000" enterkeyhint="send"></textarea><button class="chat-enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7"/></svg></button></form>`;
  const $ = (selector) => chat.querySelector(selector);
  const [log, opciones, campo, enviarBoton] = ['.chat-mensajes', '.chat-opciones', 'textarea', '.chat-enviar'].map($);
  const grande = $('.curro');
  const pequeno = boton.querySelector('.curro');
  document.body.append(boton, chat);

  // ---------- Drawing ----------
  const alFinal = () => { log.scrollTop = log.scrollHeight; };
  const burbuja = (de, texto) => {
    const nodo = crear('p', { className: `chat-mensaje chat-${de}`, textContent: texto });
    log.append(nodo);
    alFinal();
    return nodo;
  };
  const opcion = (texto, accion) => crear('button', { type: 'button', textContent: texto, onclick: accion });
  const enlaceLlamar = () => crear('a', { href: 'tel:+34680994657', textContent: t().llamar });
  const lista = () => document.getElementById('form-presupuesto')?.dataset.lista ?? '';

  const pintarOpciones = () => {
    opciones.replaceChildren();
    if (charla.whatsapp) opciones.append(crear('a', { className: 'chat-whatsapp', href: charla.whatsapp, target: '_blank', rel: 'noopener', textContent: t().whatsapp }));
    else if (!charla.mensajes.length) opciones.append(...t().opciones.map((texto) => opcion(texto, () => enviar(texto))));
  };

  const pintar = () => {
    const textos = t();
    chat.lang = charla.idioma;
    boton.lang = charla.idioma;
    globo.textContent = textos.globo;
    boton.setAttribute('aria-label', `${textos.globo} ${textos.abrir}`);
    $('.chat-nombre p').textContent = textos.subtitulo;
    $('.chat-idioma').textContent = textos.otro[0];
    $('.chat-idioma').lang = textos.otro[1];
    $('.chat-cerrar').setAttribute('aria-label', textos.cerrar);
    log.setAttribute('aria-label', textos.conversacion);
    campo.placeholder = textos.escribe;
    campo.setAttribute('aria-label', textos.escribe);
    enviarBoton.setAttribute('aria-label', textos.enviar);
    log.replaceChildren(crear('p', { className: 'chat-aviso' }, textos.aviso[0], crear('a', { href: '/politica-privacidad.html', target: '_blank', textContent: textos.aviso[1] })));
    burbuja('curro', textos.hola);
    if (lista() && !charla.mensajes.length) burbuja('curro', textos.lista);
    charla.mensajes.forEach(([de, texto]) => burbuja(de, texto));
    pintarOpciones();
  };

  // ---------- Talking ----------
  // Curro says the message word by word; screen readers get it whole.
  const decir = async (texto, despues) => {
    turno += 1;
    const mio = turno;
    const nodo = burbuja('curro', texto);
    if (!quieto()) {
      estado(grande, 'habla');
      const palabras = texto.split(/(?<=\s)/);
      const visible = crear('span', { ariaHidden: 'true' });
      log.setAttribute('aria-busy', 'true');
      nodo.replaceChildren(visible);
      for (const palabra of palabras) {
        visible.textContent += palabra;
        alFinal();
        await esperar(38);
      }
      nodo.textContent = texto;
      log.removeAttribute('aria-busy');
    }
    if (mio !== turno) return;
    estado(grande, despues);
    if (despues !== 'quieto') setTimeout(() => { if (mio === turno) estado(grande, 'quieto'); }, 1800);
  };

  const pedir = async (texto) => {
    const r = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: charla.id, mensaje: texto, lista: lista(), idioma: charla.idioma }),
      signal: AbortSignal.timeout(100_000),
    });
    if (r.status === 429) return { limite: true };
    if (!r.ok) throw new Error(`chat ${r.status}`);
    return r.json();
  };

  async function enviar(mensaje) {
    const texto = mensaje.trim();
    if (!texto || ocupado) return;
    ocupado = true;
    turno += 1;
    const propia = burbuja('cliente', texto);
    delete charla.whatsapp;
    opciones.replaceChildren();
    const puntos = crear('p', { className: 'chat-mensaje chat-curro chat-puntos', role: 'img', ariaLabel: t().pensando }, ...[1, 2, 3].map(() => crear('i')));
    log.append(puntos);
    alFinal();
    estado(grande, 'piensa');
    try {
      const r = await pedir(texto);
      puntos.remove();
      if (r.limite) throw new Error('limite');
      charla.mensajes.push(['cliente', texto], ['curro', r.respuesta]);
      if (r.whatsapp) charla.whatsapp = r.whatsapp;
      guardar();
      await decir(r.respuesta, r.enviada ? 'celebra' : 'quieto');
      if (r.enviada) log.append(crear('p', { className: 'chat-aviso', textContent: t().enviada }));
      pintarOpciones();
      if (r.fallo) opciones.append(enlaceLlamar());
      alFinal();
    } catch (error) {
      puntos.remove();
      estado(grande, 'quieto');
      const aviso = burbuja('curro', error.message === 'limite' ? t().limite : t().fallo);
      opciones.replaceChildren(opcion(t().reintentar, () => {
        propia.remove();
        aviso.remove();
        enviar(texto);
      }), enlaceLlamar());
      alFinal();
    } finally {
      ocupado = false;
    }
  }

  $('form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (ocupado) return;
    const texto = campo.value;
    campo.value = '';
    enviar(texto);
  });
  campo.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      $('form').requestSubmit();
    }
  });
  $('.chat-idioma').addEventListener('click', () => {
    if (ocupado) return;
    charla.idioma = t().otro[1];
    guardar();
    pintar();
  });

  // ---------- Opening and closing ----------
  const movil = matchMedia('(max-width: 699px)');
  // The phone keyboard covers the page instead of shrinking it, so the chat follows the visible part.
  const ajustar = () => {
    if (!chat.open) return;
    chat.style.setProperty('--vv-alto', `${visualViewport.height}px`);
    chat.style.setProperty('--vv-top', `${visualViewport.offsetTop}px`);
    alFinal();
  };
  const abrir = () => {
    if (chat.open) return;
    globo.classList.add('is-oculto');
    pintar();
    // On phones it fills the screen, so it is modal. On larger screens the page stays usable.
    if (movil.matches) chat.showModal();
    else chat.show();
    document.documentElement.style.overflow = movil.matches ? 'hidden' : '';
    document.body.classList.add('chat-abierto');
    ajustar();
    alFinal();
    if (movil.matches) $('.chat-cerrar').focus({ focusVisible: false });
    else campo.focus();
    estado(grande, 'saluda');
    turno += 1;
    const mio = turno;
    setTimeout(() => { if (mio === turno) estado(grande, 'quieto'); }, 2400);
  };
  boton.addEventListener('click', abrir);
  document.querySelectorAll('[data-chat]').forEach((enlace) => {
    enlace.hidden = false;
    enlace.addEventListener('click', abrir);
  });
  $('.chat-cerrar').addEventListener('click', () => chat.close());
  chat.addEventListener('keydown', (event) => { if (event.key === 'Escape') chat.close(); });
  chat.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    document.body.classList.remove('chat-abierto');
    boton.focus({ focusVisible: false });
  });
  window.visualViewport?.addEventListener('resize', ajustar);
  window.visualViewport?.addEventListener('scroll', ajustar);

  // ---------- Arrival ----------
  // The form has its own link to Curro, so on phones he does not stand over it.
  const formulario = document.getElementById('form-presupuesto');
  if (formulario) new IntersectionObserver(([entrada]) => document.body.classList.toggle('quote-visible', entrada.isIntersecting)).observe(formulario);
  pintar();
  if (matchMedia('(hover: hover)').matches) {
    let pendiente = false;
    window.addEventListener('pointermove', ({ clientX, clientY }) => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => {
        pendiente = false;
        const svg = chat.open ? grande : pequeno;
        const { left, top, width, height } = svg.getBoundingClientRect();
        const dx = clientX - left - width / 2;
        const dy = clientY - top - height / 4;
        const lejos = Math.hypot(dx, dy) || 1;
        svg.style.setProperty('--mx', (dx / lejos).toFixed(2));
        svg.style.setProperty('--my', (dy / lejos).toFixed(2));
      });
    }, { passive: true });
  }
  if (charla.mensajes.length) return;
  const presentar = () => {
    if (chat.open) return;
    globo.classList.remove('is-oculto');
    const callar = () => globo.classList.add('is-oculto');
    setTimeout(callar, 9000);
    const desde = window.scrollY;
    const alMover = () => {
      if (Math.abs(window.scrollY - desde) < 120) return;
      callar();
      window.removeEventListener('scroll', alMover);
    };
    window.addEventListener('scroll', alMover, { passive: true });
  };
  if (quieto()) {
    presentar();
    return;
  }
  boton.classList.add('is-llegando');
  estado(pequeno, 'anda');
  setTimeout(() => {
    boton.classList.remove('is-llegando');
    estado(pequeno, 'saluda');
    presentar();
    setTimeout(() => estado(pequeno, 'quieto'), 3200);
  }, 1900);
}
