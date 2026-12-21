# JCARGO

The site of JCARGO (https://jcargo.es), portes y mudanzas from Madrid. Plain HTML, CSS and JavaScript in `public/`, no build step. A small Worker redirects http and www to https://jcargo.es (`../src/sitio.js`) and runs the chat. The chat engine and its one dependency, the Anthropic SDK, are shared with the site at the root of the repo (`../src/`).

| Task | Command, from the repo root |
|---|---|
| Run locally | `npm run dev:jcargo` |
| Test | `npm test` |
| Deploy (a person) | `npm run deploy:jcargo` |

## Still to do

1. Add the owner's NIF and address to `aviso-legal.html`, and the NIF to `privacidad.html`: Spanish law requires both on a business site. Both pages are `noindex`.
2. Get the owner's OK on the texts.
3. Add the site and `sitemap.xml` to Google Search Console.

## The chat: Jota

Jota is the truck of the logo. He talks to visitors in Spanish and English, starts from the route they chose on the map, collects what a quote needs and emails the request to the owner. The request goes out when the visitor confirms it, or after 10 minutes of silence if they left a phone or an email. Without a contact, nothing is sent.

The chat stays hidden until `ANTHROPIC_API_KEY` and `OWNER_EMAILS` exist in this Worker. A person sets it up, from the repo root:

1. Let the domain send email: `npx wrangler@4 email sending enable jcargo.es`.
2. Add each address that receives requests and click the link Cloudflare sends to it: `npx wrangler@4 email routing addresses create <address>`.
3. Deploy, then store the secrets. Each command asks for the value:
   - `npx --yes wrangler@4 secret put OWNER_EMAILS --cwd jcargo` (separate several with commas)
   - `npx --yes wrangler@4 secret put ANTHROPIC_API_KEY --cwd jcargo`
4. Hold a real chat in Spanish and another in English, and check that both emails arrive.

To switch the chat off, delete either secret. WhatsApp alerts are optional and work as the README at the root explains, with `--cwd jcargo` on each command.

- **What he knows and how he talks:** `src/negocio.js`. He gives no figures until the owner's price rules are in `TARIFAS`.
- **The character:** `public/jota.js` draws him, and `public/styles.css` animates him.
- **Data:** the server deletes each conversation a day after its last message, or after seven days if the email could not be delivered. `privacidad.html` says so: change both together.

## Design

- **Idea:** a Spanish motorway sign. A blue panel with a white rule, road-sign lettering (Overpass, OFL licence in `public/fonts/`), and the roads that leave Madrid.
- **Route map:** the visitor chooses a city in the list or on the map, the truck drives there, and the route goes into the quote form. The button beside the list turns the route around, towards Madrid.
- **Colours** come from the logo: blue `#26269e` and red `#e9423c`. The red is for shapes and large text only; small text in red uses `#c42b26`.
- **Photo:** the van is the only real photo the brand has. Do not add generated pictures of staff or work.

## Adding a city

In `index.html`, add an `<option>` with `data-km` and `data-via`, a `<path id="ruta-...">` that starts at Madrid, and a `<g data-ciudad="...">`. A test checks that the three match. The distances are approximate.

The questions are in `index.html` twice, as text and as JSON-LD, and again in `llms.txt`. Tests check that they match.
