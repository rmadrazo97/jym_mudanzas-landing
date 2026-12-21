// Both sites: force HTTPS and the domain without www, then serve the static site or the chat.
// It has no imports, so the tests can run it without `npm ci`.

export async function servir(request, env, responder, dominio) {
  const url = new URL(request.url);
  // The local server presents requests as http://<domain>, so `npm run dev` sets LOCAL to skip the redirect.
  const publico = !env.LOCAL && (url.hostname === dominio || url.hostname === `www.${dominio}`);

  if (publico && (url.protocol === 'http:' || url.hostname !== dominio)) {
    url.protocol = 'https:';
    url.hostname = dominio;
    return Response.redirect(url.toString(), 301);
  }

  const response = await (url.pathname === '/api/chat' ? responder(request, env) : env.ASSETS.fetch(request));
  if (!publico) return response;

  const headers = new Headers(response.headers);
  headers.set('Strict-Transport-Security', 'max-age=31536000');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
