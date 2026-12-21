// JCARGO edge: force HTTPS + canonical host, then serve the static site or the chat.
// It has no imports, so the tests can run it without `npm ci`.
const CANONICAL = 'jcargo.es';

export async function servir(request, env, responder) {
  const url = new URL(request.url);
  // `npm run dev:jcargo` presents local requests as http://jcargo.es, so it sets LOCAL to skip the redirect.
  const isJcargo = !env.LOCAL && (url.hostname === CANONICAL || url.hostname === `www.${CANONICAL}`);

  if (isJcargo && (url.protocol === 'http:' || url.hostname !== CANONICAL)) {
    url.protocol = 'https:';
    url.hostname = CANONICAL;
    return Response.redirect(url.toString(), 301);
  }

  const response = await (url.pathname === '/api/chat' ? responder(request, env) : env.ASSETS.fetch(request));
  if (!isJcargo) return response;

  const headers = new Headers(response.headers);
  headers.set('Strict-Transport-Security', 'max-age=31536000');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
