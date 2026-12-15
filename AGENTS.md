# AGENTS.md: jym-mudanzas landing page

Written from source commit `2f0040849971231b4d357a20fadff878e5e4f14c`.

## What this is
This is a static landing page for a moving company in Madrid. It is plain HTML and CSS in `public/`, with no build step and no npm dependencies. Cloudflare Workers static assets serve it (`wrangler.jsonc`, with no Worker code).

Main folders and files:
- `public/`: the site (`index.html`, `404.html`, `styles.css`, `_headers` for Cloudflare response headers).
- `test/site.test.js`: structural checks on the static files, using the `node:test` runner.
- `wrangler.jsonc`: Cloudflare config. Assets come from `./public`, and the 404 page handles not-found responses.
- `.github/workflows/ci.yml`: CI runs `npm test` on Node 24 for every push and pull request.

## Commands
The onboarding `detect` script found these:

| Kind | Command |
|---|---|
| test | `npm run test` (runs `node --test`) |
| run | `npm run dev` (runs `npx wrangler@4 dev`, which downloads wrangler) |

There is no install or build step. `npm run deploy` publishes the site to Cloudflare. Per the README, only a person runs it. Agents must not run it.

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
The site carries a "not launched" state, and three pieces of it must change together:
- the `class="banner"` element in `public/index.html`
- `<meta name="robots" content="noindex">` in `public/index.html`
- `X-Robots-Tag: noindex` in `public/_headers`

The last test in `test/site.test.js` enforces this state. Go-live removes the banner, both noindex settings and that test in one change. Do not remove any of them unless the change asks for go-live.

## Risks and gaps
- History is short (3 commits). The most-changed file is `README.md`. Every other file has changed once, so no coupling data exists yet.
- If you add a page to `public/`, add it to the page list in `test/site.test.js` so the checks cover it.
- `CODEOWNERS` requires code-owner review on every path.
- Tests check structure only. Nothing checks rendering, accessibility or CSS.
