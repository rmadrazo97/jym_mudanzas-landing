# AGENTS.md: jym-mudanzas landing page

Written from source commit `2f0040849971231b4d357a20fadff878e5e4f14c`.

## What this is
This is the landing page for a moving company in Madrid. The site is plain HTML, CSS and JavaScript in `public/`, with no build step, served by Cloudflare Workers static assets. A Worker in `src/` answers `/api/chat` with the Claude API. Its only dependency is `@anthropic-ai/sdk`.

`jcargo/` is a separate site for a separate brand, JCARGO (jcargo.es), with its own Worker config, README and tests. Neither public site may mention or link to the other; a test checks it. `npm run deploy:jcargo` publishes it, and only a person runs it.

Main folders and files:
- `public/`: the site (`index.html`, `404.html`, three legal pages, `styles.css`, `_headers` for Cloudflare response headers).
- `public/app.js`: quote form, menu and scroll effects. `public/camion.js`: the truck visitors load, whose list goes into the WhatsApp message.
- `public/chat.js` and `public/curro.js`: the chat window and its character. `app.js` loads them only when `/api/chat` says the chat is active.
- `public/portes/`, `public/guardamuebles/`: service pages. They repeat the header and footer of `index.html`.
- `src/index.js`: the Worker. `src/servidor.js`: the `/api/chat` server, which JCARGO's Worker also uses, with the next two files. `src/conversacion.js`: one conversation (history, lead, alerts, deletion). `src/solicitud.js`: the lead, the email and the WhatsApp template. `src/negocio.js`: Curro's instructions and the owner's price rules.
- `public/img/`: photos from the business's own Google Maps profile, as AVIF and WebP in up to three widths. Number plates and an outdated email and website on the vans are cropped or masked: do not swap in the originals.
- `public/fonts/`: Mona Sans with its OFL licence.
- `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt`: for search engines and AI assistants. Keep their facts in step with `index.html`.
- `test/site.test.js`: structural checks on the static files, using the `node:test` runner. `test/landing.test.js`: content, form, truck, JSON-LD and colour checks.
- `test/chat.test.js`: the chat server with a fake Claude, clock and storage. Tests must not import `src/index.js`, `src/servidor.js` or `jcargo/src/index.js`: CI runs without `npm ci`.
- `wrangler.jsonc`: Cloudflare config. Assets come from `./public`, and the 404 page handles not-found responses.
- `.github/workflows/ci.yml`: CI runs `npm test` on Node 24 for every push and pull request.

## Commands
The onboarding `detect` script found these:

| Kind | Command |
|---|---|
| test | `npm run test` (runs `node --test`) |
| run | `npm run dev` (runs `npx wrangler@4 dev`, which downloads wrangler) |

There is no build step. `npm ci` installs the SDK, which `npm run dev` and the deploy need and the tests do not. `npm run deploy` publishes the site to Cloudflare. Per the README, only a person runs it. Agents must not run it.

## Baseline (at the commit above)
- Install: none. Build: none. The build counts as passing.
- Tests: all 3 runs passed. 0 tests failed and 0 were flaky.
- Smoke: none.

## Conventions
- Node `>=24` (`package.json` engines; CI uses Node 24). The project uses ES modules (`"type": "module"`).
- Tests use only built-in `node:test` and `node:assert`, with no dependencies. Each page in `public/` must have `<html lang="es">`, exactly one `<title>` and one `<h1>`. Every local `href`/`src` must point to an existing file or element id.
- Site content is in Spanish.
- No lint or format tool is configured.
- Do not edit or commit `node_modules/` or `.wrangler/` (both are git-ignored).

## Not launched yet
The site carries a "not launched" state, and these pieces must change together:
- `<meta name="robots" content="noindex">` in every page
- `X-Robots-Tag: noindex` in `public/_headers`

The last test in `test/site.test.js` enforces this state. Go-live removes both noindex settings and that test in one change. Do not remove any of them unless the change asks for go-live.

## Risks and gaps
- History is short (3 commits). The most-changed file is `README.md`. Every other file has changed once, so no coupling data exists yet.
- If you add a page to `public/`, add it to the page list in `test/site.test.js` so the checks cover it.
- `CODEOWNERS` requires code-owner review on every path.
- Tests check structure only. Nothing checks rendering, accessibility or CSS.
