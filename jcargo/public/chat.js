// The chat with Jota. app.js loads it only when /api/chat says the assistant is active.

import { dibujarJota, estado } from './jota.js';

export const TEXTOS = {
  es: {
    globo: '¿Adónde vamos?',
    abrir: 'Hablar con Jota, el asistente con IA de JCARGO',
    subtitulo: 'Tu copiloto con IA en JCARGO',
    otro: ['English', 'en'],
    cerrar: 'Cerrar el chat',
    conversacion: 'Conversación con Jota',
    hola: 'Hola, soy Jota, el camión de JCARGO. Hoy voy de copiloto: dime de dónde sales y adónde vas, y preparamos tu presupuesto.',
    ruta: (r) => `Hola, soy Jota, el camión de JCARGO y tu copiloto. Has marcado esta ruta en el mapa: ${r}. ¿Es la tuya?`,
    opciones: ['Me mudo a otra ciudad', 'Es un porte suelto', 'Necesito el elevador'],
    opcionesRuta: ['Sí, es esa', 'No, es otra ruta'],
    escribe: 'Escribe tu mensaje',
    enviar: 'Enviar',
    pensando: 'Jota está escribiendo',
    aviso: ['Hablas con una inteligencia artificial. Usamos lo que escribas para preparar tu presupuesto. ', 'Privacidad'],
    enviada: 'Solicitud enviada al equipo.',
    whatsapp: 'Seguir por WhatsApp',
    fallo: 'Me he quedado sin cobertura y no he recibido tu mensaje. Prueba otra vez, o llámanos al 613 51 14 82.',
    limite: 'Hay atasco: espera un minuto y vuelve a escribirme.',
    reintentar: 'Reintentar',
    llamar: 'Llamar',
  },
  en: {
    globo: 'Where are we going?',
    abrir: 'Talk to Jota, the JCARGO AI assistant',
    subtitulo: 'Your AI co-driver at JCARGO',
    otro: ['Español', 'es'],
    cerrar: 'Close the chat',
    conversacion: 'Conversation with Jota',
    hola: "Hi, I'm Jota, the JCARGO truck. Today I'm your co-driver: tell me where you're leaving from and where you're going, and we'll prepare your quote.",
    ruta: (r) => `Hi, I'm Jota, the JCARGO truck and your co-driver. You picked this route on the map: ${r}. Is it yours?`,
    opciones: ["I'm moving to another city", 'Just a few items', 'I need the outside lift'],
    opcionesRuta: ["Yes, that's it", "No, it's a different route"],
    escribe: 'Write your message',
    enviar: 'Send',
    pensando: 'Jota is typing',
    aviso: ["You're talking to an AI. We use what you write to prepare your quote. ", 'Privacy (in Spanish)'],
    enviada: 'Request sent to the team.',
    whatsapp: 'Continue on WhatsApp',
    fallo: "I lost signal and didn't get your message. Try again, or call us on +34 613 51 14 82.",
    limite: 'Heavy traffic: wait a minute, then write to me again.',
    reintentar: 'Try again',
    llamar: 'Call',
  },
};

const CLAVE = 'jota';
const nueva = (idioma) => ({ id: crypto.randomUUID(), idioma, ruta: '', mensajes: [] });

function recordar() {
  try {
    const guardada = JSON.parse(sessionStorage.getItem(CLAVE));
    if (guardada?.id && TEXTOS[guardada.idioma] && Array.isArray(guardada.mensajes)) return guardada;
  } catch { /* Private mode or old data: start again. */ }
  return nueva('es');
}

const crear = (etiqueta, props = {}, ...hijos) => {
  const nodo = Object.assign(document.createElement(etiqueta), props);
  nodo.append(...hijos);
  return nodo;
};

const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esperar = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export function montarChat() {
  const charla = recordar();
  let ocupado = false;
  let turno = 0;
  const t = () => TEXTOS[charla.idioma];
  const guardar = () => {
    try { sessionStorage.setItem(CLAVE, JSON.stringify(charla)); } catch { /* The chat works without it. */ }
  };

  // ---------- Elements ----------
  const globo = crear('span', { className: 'chat-globo es-oculto' });
  const boton = crear('button', { type: 'button', className: 'chat-boton' }, globo);
  boton.setAttribute('aria-haspopup', 'dialog');
  boton.insertAdjacentHTML('beforeend', dibujarJota());

  const chat = crear('dialog', { className: 'chat' });
  chat.setAttribute('aria-labelledby', 'chat-titulo');
  chat.innerHTML = `<div class="chat-cabecera">${dibujarJota()}
<div class="chat-nombre"><h2 id="chat-titulo">Jota</h2><p></p></div>
<div class="chat-controles"><button type="button" class="chat-idioma"></button><button type="button" class="chat-cerrar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button></div></div>
<div class="chat-mensajes" role="log" tabindex="0"></div>
<div class="chat-opciones"></div>
<form class="chat-formulario"><textarea rows="1" maxlength="1000" enterkeyhint="send"></textarea><button class="chat-enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7"/></svg></button></form>`;
  const $ = (selector) => chat.querySelector(selector);
  const [log, opciones, campo, enviarBoton] = ['.chat-mensajes', '.chat-opciones', 'textarea', '.chat-enviar'].map($);
  const grande = $('.jota');
  const pequeno = boton.querySelector('.jota');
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
  const enlaceLlamar = () => crear('a', { href: 'tel:+34613511482', textContent: t().llamar });

  const pintarOpciones = () => {
    opciones.replaceChildren();
    if (charla.whatsapp) opciones.append(crear('a', { className: 'chat-whatsapp', href: charla.whatsapp, target: '_blank', rel: 'noopener', textContent: t().whatsapp }));
    else if (!charla.mensajes.length) opciones.append(...(charla.ruta ? t().opcionesRuta : t().opciones).map((texto) => opcion(texto, () => enviar(texto))));
  };

  const pintar = () => {
    const textos = t();
    // The route chosen on the map is fixed once the conversation starts.
    if (!charla.mensajes.length) charla.ruta = document.getElementById('formulario')?.dataset.ruta ?? '';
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
    log.replaceChildren(crear('p', { className: 'chat-aviso' }, textos.aviso[0], crear('a', { href: '/privacidad.html', target: '_blank', textContent: textos.aviso[1] })));
    burbuja('jota', charla.ruta ? textos.ruta(charla.ruta) : textos.hola);
    charla.mensajes.forEach(([de, texto]) => burbuja(de, texto));
    pintarOpciones();
  };

  // ---------- Talking ----------
  // Jota says the message word by word; screen readers get it whole.
  const decir = async (texto, despues) => {
    turno += 1;
    const mio = turno;
    const nodo = burbuja('jota', texto);
    if (!quieto()) {
      estado(grande, 'habla');
      const visible = crear('span', { ariaHidden: 'true' });
      log.setAttribute('aria-busy', 'true');
      nodo.replaceChildren(visible);
      for (const palabra of texto.split(/(?<=\s)/)) {
        visible.textContent += palabra;
        alFinal();
        await esperar(36);
      }
      nodo.textContent = texto;
      log.removeAttribute('aria-busy');
    }
    if (mio !== turno) return;
    estado(grande, despues);
    if (despues !== 'quieto') setTimeout(() => { if (mio === turno) estado(grande, 'quieto'); }, 1900);
  };

  const pedir = async (texto) => {
    const r = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: charla.id, mensaje: texto, contexto: charla.ruta, idioma: charla.idioma }),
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
    const flechas = crear('p', { className: 'chat-mensaje chat-jota chat-flechas', role: 'img', ariaLabel: t().pensando }, ...[1, 2, 3].map(() => crear('i')));
    log.append(flechas);
    alFinal();
    estado(grande, 'piensa');
    try {
      const r = await pedir(texto);
      flechas.remove();
      if (r.limite) throw new Error('limite');
      charla.mensajes.push(['cliente', texto], ['jota', r.respuesta]);
      if (r.whatsapp) charla.whatsapp = r.whatsapp;
      guardar();
      await decir(r.respuesta, r.enviada ? 'celebra' : 'quieto');
      if (r.enviada) log.append(crear('p', { className: 'chat-aviso', textContent: t().enviada }));
      pintarOpciones();
      if (r.fallo) opciones.append(enlaceLlamar());
      alFinal();
    } catch (error) {
      flechas.remove();
      estado(grande, 'quieto');
      const aviso = burbuja('jota', error.message === 'limite' ? t().limite : t().fallo);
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

  $('form').addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (ocupado) return;
    const texto = campo.value;
    campo.value = '';
    enviar(texto);
  });
  campo.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter' && !evento.shiftKey && !evento.isComposing) {
      evento.preventDefault();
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
  let origen = boton;
  const abrir = (evento) => {
    if (chat.open) return;
    origen = evento.currentTarget;
    globo.classList.add('es-oculto');
    if (!ocupado) pintar();
    // On phones it fills the screen, so it is modal. On larger screens the page stays usable.
    if (movil.matches) chat.showModal();
    else chat.show();
    document.documentElement.style.overflow = movil.matches ? 'hidden' : '';
    document.body.classList.add('chat-abierto');
    ajustar();
    alFinal();
    if (movil.matches) $('.chat-cerrar').focus({ focusVisible: false });
    else campo.focus();
    if (ocupado) return;
    estado(grande, 'saluda');
    turno += 1;
    const mio = turno;
    setTimeout(() => { if (mio === turno) estado(grande, 'quieto'); }, 2200);
  };
  boton.addEventListener('click', abrir);
  document.querySelectorAll('[data-chat]').forEach((enlace) => {
    enlace.hidden = false;
    enlace.addEventListener('click', abrir);
  });
  $('.chat-cerrar').addEventListener('click', () => chat.close());
  chat.addEventListener('keydown', (evento) => { if (evento.key === 'Escape') chat.close(); });
  chat.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    document.body.classList.remove('chat-abierto');
    origen.focus({ focusVisible: false });
  });
  window.visualViewport?.addEventListener('resize', ajustar);
  window.visualViewport?.addEventListener('scroll', ajustar);

  // ---------- Arrival ----------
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
        const dy = clientY - top - height / 2;
        const lejos = Math.hypot(dx, dy) || 1;
        svg.style.setProperty('--mx', (dx / lejos).toFixed(2));
        svg.style.setProperty('--my', (dy / lejos).toFixed(2));
      });
    }, { passive: true });
  }
  if (charla.mensajes.length) return;
  const presentar = () => {
    if (chat.open) return;
    globo.classList.remove('es-oculto');
    const callar = () => globo.classList.add('es-oculto');
    setTimeout(callar, 8000);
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
  estado(pequeno, 'llega');
  setTimeout(() => {
    estado(pequeno, 'saluda');
    presentar();
    setTimeout(() => estado(pequeno, 'quieto'), 2600);
  }, 1300);
}
