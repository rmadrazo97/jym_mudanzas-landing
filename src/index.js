// Worker for mudanzasjym.es: the redirects, the static files from public/ and the chat, /api/chat.

import { MARCA } from './negocio.js';
import { crearConversacion, responder } from './servidor.js';
import { servir } from './sitio.js';

export const Conversacion = crearConversacion(MARCA);

export default { fetch: (request, env) => servir(request, env, responder, 'mudanzasjym.es') };
