# JYM Mudanzas landing page

Static landing page for a moving company in Madrid. Plain HTML and CSS in `public/`, no build step and no dependencies, served by Cloudflare Workers static assets.

| Task | Command |
|---|---|
| Run locally | `npm run dev` |
| Test | `npm test` |
| Deploy (a person, never the factory) | `npm run deploy` |

The site is not launched: the banner, the `noindex` meta tags and the `X-Robots-Tag` header stay until go-live.

Changes go through the agentic software factory: `factory request --app jym-mudanzas "<change>"`.
