// Worker for the chat: /api/chat. Everything else is a static file from public/.

import { MARCA } from './negocio.js';
import { crearConversacion, responder } from './servidor.js';

export const Conversacion = crearConversacion(MARCA);

export default {
  fetch: (request, env) => (new URL(request.url).pathname === '/api/chat' ? responder(request, env) : env.ASSETS.fetch(request)),
};
