// Worker for jcargo.es. The chat engine is shared with the site at the root of the repo.

import { crearConversacion, responder } from '../../src/servidor.js';
import { servir } from '../../src/sitio.js';
import { MARCA } from './negocio.js';

export const Conversacion = crearConversacion(MARCA);

export default { fetch: (request, env) => servir(request, env, responder, 'jcargo.es') };
