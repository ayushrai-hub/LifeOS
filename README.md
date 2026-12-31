# LifeOS

Personal knowledge base, static engineering publication, and read-only agent surface for Ayush Rai, served at [life.ayushrai.site](https://life.ayushrai.site/).

`knowledge/` is the single source of truth. The website is generated as static HTML, Markdown, and JSON with zero frontend frameworks, plus Vercel middleware and serverless functions.

## Layout

| Path | Purpose |
| --- | --- |
| `knowledge/` | Canonical entities, narratives, principles, articles, books, career, and work data |
| `sites/` | Generated public HTML, Markdown twins (`index.md`), and JSON twins (`index.json`) |
| `scripts/` | Build generators, SEO/search indexers, and QA checks |
| `api/`, `agent/`, `middleware.js` | Vercel serverless endpoints, content negotiation (`Accept: text/markdown`), and agent mode |
| `discovery/` | Agent discovery docs served at root URLs via `vercel.json` rewrites (`/openapi.json`, `/auth.md`, `/site.json`, `/site.md`) |
| `packages/` | Client SDKs and CLIs (`life-ayushrai` for JS/Node, `life_ayushrai` for Python, `life-go` for Go) |
| `docs/` | Architecture and content workflow documentation |

## Local Development

Requires Node.js 24 (`engines.node: 24.x`).

```bash
npm install
npm run local   # Full preview on http://localhost:3000 via vercel dev (rewrites, middleware, api/)
```

`npm start` runs a plain static HTTP server without rewrites, middleware, or `/api` routes.

## Build & Verification

```bash
npm run build:home         # Regenerate homepage (sites/www/index.html, index.md)
npm run build:principles   # Regenerate /principles from knowledge/principles/principles.json
npm run build:articles     # Regenerate /articles from knowledge/articles/*.md
npm run build:collections  # Regenerate work, portfolio, conferences, skills, autonomous-ai
npm run build:search       # Rebuild site search index
npm run build:seo          # Rebuild metadata, sitemap.xml, and search index
npm run qa                 # Static QA (no em dashes, viewports, catalog coverage)
npm run check:agent        # Verify negotiation, discovery, MCP, OAuth, and API routes
npm run check:search       # Verify search index and ranking tests
npm run validate           # Validate knowledge entities
```

## Agent & Developer Surfaces

- **Agent entrypoints:** [llms.txt](llms.txt), [AGENTS.md](AGENTS.md), [Developer Portal](https://life.ayushrai.site/developers), [OpenAPI](https://life.ayushrai.site/openapi.json)
- **Content negotiation:** Any page returns Markdown with `Accept: text/markdown`, a known AI crawler User-Agent, or `?format=md`.
- **Skills:** `npx skills add ayushrai-hub/LifeOS` ([skills/README.md](skills/README.md))

## Deployment

Deployed on Vercel as a single static + serverless project configured in [vercel.json](vercel.json) (not Vercel Services mode). There is no remote build step that regenerates static pages; run the relevant `npm run build:*` script and commit updated files under `sites/` before pushing.

## Editing Rules

- Update facts in `knowledge/` first, then regenerate `sites/`.
- Do not invent metrics, audience sizes, employer impact numbers, or private addresses.
- Do not use em dashes (U+2014); `npm run qa` fails on them.
- Keep `knowledge/github/repositories/expert-o/` and secrets uncommitted (enforced by `.gitignore` and `.vercelignore`).
