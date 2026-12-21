# Landing page brief

> Brief for the first version. The December 2026 redesign keeps its facts, colours, form, legal and quality rules, and replaces its fonts, page order and photo slots.

Build the full landing page for Transportes J&M (also Portes y Mudanzas JyM / Mudanzas JyM), a moving, freight and storage company in Madrid. Replace the placeholder content of public/index.html. Mobile first at 390px, then tablet and desktop. All visible text, aria-labels and errors in natural Peninsular Spanish (tú, warm, professional).

STACK
Keep this repo's stack: plain HTML, CSS and one small vanilla JS file in public/. No framework, no build step, no npm dependencies, no Worker code, no third-party scripts, no analytics or cookies. Self-host fonts as woff2 with their licence (Plus Jakarta Sans for headings, Inter for body; preload, font-display swap); no Google Fonts requests. If fonts cannot be fetched, use system-ui and say so. The page must work and be fully readable without JavaScript.

FACTS (use only these; invent no awards, years, figures, certifications or customer names)
- Address: C. Portugal, 3, 28224 Pozuelo de Alarcón, Madrid, España
- Area: Pozuelo de Alarcón, Madrid capital, toda la Comunidad de Madrid, y rutas y guardamuebles en España
- Phones: +34 680 99 46 57 (primary), +34 650 55 91 58 (secondary)
- WhatsApp: https://wa.link/4qg6uy. Instagram: https://www.instagram.com/mudanzas_jym (@mudanzas_jym)
- Google: 5,0 de 5, 41 reseñas
- Services: mudanzas personalizadas (pisos, chalets, oficinas); portes económicos y urgentes (muebles, recogidas en IKEA y tiendas); transporte de mercancías (particulares y empresas); guardamuebles en España (reformas o cambios de vivienda)
- Brand line: "Un cambio bien hecho no se nota, se vive."
- Main CTA text: ¡Pide tu presupuesto ya!
- Email: contacto@mudanzasjym.es (mailto link). The mailbox will be set up before go-live. Never use the old mudanzasjym.com address.

LOOK
Trustworthy local Madrid moving team: clean Swiss grid, generous whitespace, bold headings (tracking -0.02em). Not a SaaS template. Only these colours: orange #EF7B1D (hover #D96810, tint #FEF3E8), charcoal #555555, deep charcoal #2B2B2B, body #3D3D3D, white, #F6F6F4, hairline #E4E4E0, and WhatsApp green #25D366 only for WhatsApp in the mobile bar. No blue, navy or purple.
WCAG AA is required. White on #EF7B1D is only 2.8:1, so text on orange must be #2B2B2B (5.07:1). On hover keep AA too: #2B2B2B on #D96810 is 4.0:1, so keep the fill orange #EF7B1D and show hover by lift and shadow, or use large bold text. Orange text only on #2B2B2B or for large decorative use, never as small text on white or #555555. Text or icon on #25D366 is #2B2B2B.
Logo: use the existing files public/brand/logo-jm.svg (header, 36px mobile, 44-48px desktop, alt "Transportes J&M - Portes y Mudanzas en Madrid"), logo-jm-dark.svg (footer) and monogram-jm.svg (SVG favicon). Never redraw or recolour them.
Photos: none exist yet. Use clean fixed-ratio slots with a simple on-brand SVG of a white box truck, and an HTML comment TODO for the real photo. No visible "TODO" text, no stock photos.

PAGE ORDER
Sticky header: mobile 64px row with logo, call icon, compact "Presupuesto" button and menu button; desktop logo, links (Servicios, Cómo trabajamos, Opiniones, Preguntas frecuentes), 680 99 46 57 and the main CTA. Frosted white once scrolled.
1. Hero: "★ 5,0 en Google (41 reseñas) · Comunidad de Madrid"; H1 "Tu mudanza en Madrid sin estrés, sin roturas y con precio cerrado."; two-line pitch naming the four services; main CTA to #presupuesto and "Escribir por WhatsApp"; truck visual with badge "Presupuesto rápido y sin compromiso". At 390px the proof, H1 and main CTA are above the fold.
2. Proof strip (2x2 mobile, 4 columns desktop): 5,0 ★ en Google Maps (41 reseñas); Pozuelo, Madrid y rutas nacionales; trato directo, sin intermediarios ni comisiones; respuesta rápida por WhatsApp y teléfono.
3. Problem and solution, 3 cards: precios sorpresa → presupuesto claro desde el minuto uno; muebles golpeados o mal desmontados → protección y embalaje cuidadoso; retrasos y falta de comunicación → puntualidad y contacto directo.
4. Four service cards (1 column mobile, 2x2 desktop), each with "Consultar este servicio →" that preselects that service in the form and scrolls to it.
5. Cómo trabajamos, 3 steps: cuéntanos qué necesitas (WhatsApp, teléfono o formulario; fotos o vídeo por WhatsApp); recibe tu presupuesto sin compromiso; nos encargamos de todo (carga, transporte protegido, descarga).
6. #presupuesto: form first on mobile, then a charcoal contact card with round orange icons (address, both phones, WhatsApp, email, web); side by side on desktop.
7. Opiniones on #2B2B2B: 5,0/5, 41 reseñas, orange stars, and a button "Ver las reseñas en Google Maps" using a Google Maps search URL for the business name and address. No real reviews have been supplied, so show no review cards and no invented quotes; leave an HTML comment where 3 verbatim reviews will go.
8. FAQ with native details/summary, rows at least 52px: plantas y alimentos (practical, honest advice); cómo se calcula el presupuesto y fotos por WhatsApp; portes pequeños y recogidas en IKEA y tiendas; solo Madrid o rutas nacionales; cómo funciona el guardamuebles; con cuánta antelación reservar. Where the facts above give no answer (prices, deadlines, storage conditions), say it depends and invite them to ask.
9. Final CTA with the brand line, main CTA and "Llamar: 680 99 46 57", then a #2B2B2B footer: dark logo, short summary, Instagram, address, both phones, email, and links to Aviso Legal, Política de Privacidad and Política de Cookies.
Sticky bottom bar on mobile only: Llamar (tel:+34680994657), WhatsApp, Presupuesto. Safe-area padding; it must never cover the footer or the focused form field.

FORM
There is no server. The single submit button "¡Pide tu presupuesto ya!" validates and opens https://wa.me/34680994657?text=... with every answer in a readable, properly encoded Spanish message. State next to the button that it opens WhatsApp and the customer sends the message there. Afterwards show "Hemos abierto WhatsApp: pulsa enviar para que recibamos tu solicitud" with a link to open it again; never claim the request was received. Nothing is stored or sent anywhere else.
Fields: tipo de servicio (Mudanza completa, Porte / muebles sueltos, Transporte de mercancías, Guardamuebles); origen; destino (optional for Guardamuebles); ¿hay ascensor? (Sí, en ambos / Solo en uno / No hay ascensor); fecha aproximada (optional); nombre; teléfono; required checkbox "He leído y acepto la Política de Privacidad" with link. Labels always visible, clear inline errors tied to their fields, focus moves to the first error, right input types, inputmode and autocomplete, 16px inputs, single column on mobile. Without JavaScript, offer the phone and WhatsApp links instead.

MOTION (CSS plus IntersectionObserver)
Only transform, opacity and clip-path. Hero fade-up with 80ms stagger that does not delay LCP; 2px orange scroll progress bar under the header; one-time section reveals with 60ms stagger; the process line draws between steps; button lift and press; card border, lift and arrow nudge; FAQ icon rotation; menu and bottom bar slide. With prefers-reduced-motion: reduce, no movement. Content must never stay hidden if JS fails.

LEGAL PAGES
Add public/aviso-legal.html, politica-privacidad.html and politica-cookies.html in Spanish, same style, fitted to the facts: static site, no cookies, no analytics, quote details go to WhatsApp by the customer's own action, hosted by Cloudflare. The contact email is contacto@mudanzasjym.es. The owner's legal name and NIF are unknown: mark each one visibly as [PENDIENTE: ...], never invent them.

SEO
Title "Mudanzas y Portes en Madrid y Pozuelo | Transportes J&M (Mudanzas JyM)"; a concise description with Pozuelo de Alarcón, Madrid, mudanzas, portes y guardamuebles; canonical https://mudanzasjym.es/; Open Graph text tags; valid MovingCompany JSON-LD with name, url, logo, address, both phones, email, areaServed and sameAs Instagram. Leave out aggregateRating: Google does not accept ratings taken from another site in a business's own markup.

QUALITY
No horizontal scroll at 360, 390, 768 or 1280px; tap targets at least 44x44px; visible focus; semantic landmarks; one h1 per page; no layout shift; paragraphs of at most 3 lines. Avoid clichés such as "soluciones integrales", "eleva tu experiencia", "sinergia", "en el mundo actual".

TESTS (node:test, no dependencies)
Keep the existing tests passing and add the new pages to the page list. Add tests for: both tel links and the WhatsApp links; the generated WhatsApp message, including accents, ñ and & (keep that function importable); JSON-LD parses and has no aggregateRating; contacto@mudanzasjym.es is the only email address on the site, with a working mailto link; only the allowed colours are used in the CSS.

NOT IN SCOPE
Deploying, wrangler.jsonc, .github/, and go-live: keep the "Sitio en construcción" banner, every noindex setting and the test that checks them; new pages are noindex too. No email sending or server.
