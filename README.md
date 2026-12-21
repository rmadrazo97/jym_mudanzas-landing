# JYM Mudanzas landing page

This repo also holds a second, independent site: JCARGO (jcargo.es), in [`jcargo/`](jcargo/README.md). It has its own Worker, brand and tests. Everything below is about mudanzasjym.es.

Landing page for a moving company in Madrid. The site is plain HTML, CSS and JavaScript in `public/`, with no build step. The chat (Curro) is a small Cloudflare Worker in `src/` that uses the Claude API. Its only dependency is the Anthropic SDK.

| Task | Command |
|---|---|
| Install | `npm ci` |
| Run locally | `npm run dev` |
| Test | `npm test` |
| Deploy (a person, never the factory) | `npm run deploy` |

The site is online but not launched: the `noindex` meta tags and the `X-Robots-Tag` header stay until go-live. Until then no search engine or AI assistant will list it.

## Go-live checklist

1. Fill in the legal name and NIF marked `[PENDIENTE: ...]` in the three legal pages.
2. Check that `contacto@mudanzasjym.es` receives email.
3. Get the owner's OK for two photos: the worker whose face is visible in the hero and in `img/og.jpg`, and the storage corridor shown as their guardamuebles.
4. In one change: remove `X-Robots-Tag: noindex` in `public/_headers` and the last test in `test/site.test.js`. In `index.html`, replace the robots meta tag with `<meta name="robots" content="index, follow, max-image-preview:large">`. Do the same in `portes/` and `guardamuebles/`. Remove it from the legal pages, and keep it in `404.html`.
5. A person runs `npm run deploy`, then adds the site and `sitemap.xml` to Google Search Console and Bing Webmaster Tools. Check that the live `/robots.txt` matches `public/robots.txt`: Cloudflare can add its own rules or block AI crawlers from the dashboard.

## The chat: Curro

Curro talks to visitors in Spanish and English, collects what a quote needs and sends the request to the owner. The request goes out when the visitor confirms it, or after 10 minutes of silence if they left a phone or an email. Without a contact, nothing is sent.

The chat stays hidden until `ANTHROPIC_API_KEY` and `OWNER_EMAILS` exist. A person sets it up:

1. Create an API key in the [Claude Console](https://platform.claude.com/) and set a monthly spend limit there.
2. Let the domain send email: `npx wrangler@4 email sending enable mudanzasjym.es`.
3. Add each address that receives requests and click the link Cloudflare sends to it: `npx wrangler@4 email routing addresses create <address>`. Sending to verified addresses is free.
4. Deploy, then store the secrets. Each command asks for the value:
   - `npx wrangler@4 secret put ANTHROPIC_API_KEY`
   - `npx wrangler@4 secret put OWNER_EMAILS` (separate several with commas)
5. Hold a real chat in Spanish and another in English, and check that both emails arrive.

**WhatsApp alerts (optional).** They need a WhatsApp Business Platform account with its own number, not the owners' numbers. Create a utility template in Spanish (`es`) with this body:

```
Nueva solicitud desde la web.
Nombre: {{1}}
Contacto: {{2}}
Servicio: {{3}}
Resumen: {{4}}
El detalle completo está en el email.
```

Then store `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TEMPLATE` (the template's name) and `OWNER_WHATSAPP` (numbers with country code, separated by commas) as secrets. Meta charges for each alert. Without this, the email has a button that opens WhatsApp with the client, and the visitor can continue on WhatsApp at the end of the chat.

**Prices.** Curro gives no figures until the owner's rules are in `TARIFAS`, in `src/negocio.js`. What he knows about the business is in the same file.

**Shared engine.** `src/servidor.js`, `src/conversacion.js` and `src/solicitud.js` also run the JCARGO chat, so a change there affects both sites. Each brand has its own `negocio.js`, Worker, secrets and conversations.

**Data.** The server deletes each conversation a day after its last message, or after seven days if the alert could not be delivered. The privacy policy says so: change both together.

## Content that goes out of date

- The Google rating, the number of reviews and the mention counts (`index.html`, `llms.txt`) were read on Google Maps on 21 December 2026.
- The questions are in `index.html`, `portes/` and `guardamuebles/` twice, as text and as JSON-LD. A test checks that they match.
- Curro repeats the phones, the address and the Google rating in `src/negocio.js`.

## Links for ads

`/?servicio=mudanza`, `portes`, `mercancias` or `guardamuebles` opens the page with that service already chosen in the form.

Changes go through the agentic software factory: `factory request --app jym-mudanzas "<change>"`.
