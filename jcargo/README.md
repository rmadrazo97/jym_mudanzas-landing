# JCARGO

The site of JCARGO (https://jcargo.es), portes y mudanzas from Madrid. Plain HTML, CSS and JavaScript in `public/`, no build step and no dependencies. A small Worker (`src/index.js`) redirects http and www to https://jcargo.es.

| Task | Command, from the repo root |
|---|---|
| Run locally | `npm run dev:jcargo` |
| Test | `npm test` |
| Deploy (a person) | `npm run deploy:jcargo` |

## Before the first deploy

1. Fill in the text marked `[PENDIENTE: ...]` in `aviso-legal.html` and `privacidad.html`: Spanish law requires a business site to identify its owner. Until then both pages are `noindex`.
2. Get the owner's OK on the texts.
3. After deploying, add the site and `sitemap.xml` to Google Search Console.

## Design

- **Idea:** a Spanish motorway sign. A blue panel with a white rule, road-sign lettering (Overpass, OFL licence in `public/fonts/`), and the roads that leave Madrid.
- **Route map:** the visitor chooses a city in the list or on the map, the truck drives there, and the route goes into the quote form. The button beside the list turns the route around, towards Madrid.
- **Colours** come from the logo: blue `#26269e` and red `#e9423c`. The red is for shapes and large text only; small text in red uses `#c42b26`.
- **Photo:** the van is the only real photo the brand has. Do not add generated pictures of staff or work.

## Adding a city

In `index.html`, add an `<option>` with `data-km` and `data-via`, a `<path id="ruta-...">` that starts at Madrid, and a `<g data-ciudad="...">`. A test checks that the three match. The distances are approximate.

The questions are in `index.html` twice, as text and as JSON-LD, and again in `llms.txt`. Tests check that they match.
