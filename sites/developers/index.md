# life.ayushrai.site API

 Developer portal for the free, read-only life.ayushrai.site API. Nothing here writes data.

 Looking for a human page? Use [site search](/sites/search) (press / or the top-right Search control) or open [Story](/about/story), [Projects & Learning](/sites/projects-and-learning), or [Contact](/sites/contact).

## Start here

 These are readable HTML pages. Raw JSON or markdown files are linked from each page for agents.

 - [Auth](/auth); free public-read bearer token

 - [Pricing](/pricing); everything listed is free

 - [OpenAPI overview](/developers/openapi); then [openapi.json](/openapi.json)

 - [Jobs API](/developers/jobs); async `202` + poll

 - [MCP servers](/mcp) · [SDK](/sdk) · [CLI](/cli)

 - [Sandbox page](/sandbox/) · [live sandbox JSON](/api/v1/sandbox/)

 - [Versioning and deprecation](/developers/deprecation/)

 - [Traffic classes](/developers/traffic); agent vs human vs other

 - [site.json](/site.json) · [site.md](/site.md); full scrape surfaces

## Quickstart

 The site is a knowledge base, not a multi-tenant app. These calls return public facts about Ayush Rai.

```
curl -sS https://life.ayushrai.site/llms.txt
curl -sS -H 'Accept: text/markdown' https://life.ayushrai.site/
curl -sS 'https://life.ayushrai.site/ask?query=Who%20is%20Ayush%20Rai'
curl -sS https://life.ayushrai.site/api/v1/sandbox
```

## Sandbox

 The sandbox is [/api/v1/sandbox](/api/v1/sandbox). It needs no API key and no bearer token. The response is the same public catalog as the rest of the site, with the header `X-Sandbox: true`. It does not create records, send email, or touch a private dataset, because this site does not have one. A short explanation is on the [sandbox page](/sandbox/).

## API

 Documentation for agents starts at [llms.txt](/llms.txt) and the [OpenAPI overview](/developers/openapi) ([JSON](/openapi.json)). The API catalog is at [/.well-known/api-catalog](/.well-known/api-catalog). `GET /ask/` answers a question. `POST /api/v1/batch/` answers up to ten questions immediately. `POST /api/v1/jobs/` returns `202 Accepted` with a `Location` poll URL; see the [Jobs API guide](/developers/jobs). Directory URLs may omit a trailing slash. `GET /api` and `GET /api/v1` return `401` with `WWW-Authenticate` until you follow [Auth](/auth). Errors are JSON with `error.code`, `error.message`, and links to docs. List responses accept `page` and `limit`. Responses advertise soft `RateLimit-*` headers (120 per 60 seconds). POST callers may send `Idempotency-Key`.

 There is no private API key to provision. Self-serve registration is free and instant: `POST /oauth/register` (RFC 7591 dynamic client registration) returns a public `client_id`, and `POST /oauth/token` returns the non-secret bearer `public-read`, which only repeats the public pages. Anonymous registration at `/agent/identity` works too. Use the sandbox when you want to skip that handshake. Public pricing is on [Pricing](/pricing) (everything listed is free). Versioning and Sunset rules are on the [deprecation policy](/developers/deprecation/) page.

```
curl -sS -X POST https://life.ayushrai.site/api/v1/jobs/ \
 -H 'content-type: application/json' \
 -d '{"queries":["Who is Ayush Rai?","projects"]}'
```

## Errors

 API failures return JSON with `error.code`, `error.message`, `error.status`, `error.hint`, and links to docs. Unknown `/api`, `/v1`, `/mcp`, `/oauth`, and `/agent` paths never return HTML error pages. Clients that Prefer `application/problem+json` receive an RFC 9457-shaped body.

## MCP

 Human index: [life.ayushrai.site MCP servers](/mcp). Plugin map: [`/mcp.json`](/mcp.json).

 - [Product server](/mcp/product) for profile, contact, search, and booking links ([/mcp/knowledge](/mcp/knowledge) alias).

 - [Docs server](/mcp/docs) for the public page index.

 - [Catalog](/.well-known/ai-catalog.json) linking both server cards.

 - Smithery listing: [ayushrai0211/life-ayushrai](https://smithery.ai/servers/ayushrai0211/life-ayushrai) (product MCP at `https://life.ayushrai.site/mcp/product`).

 - Official MCP Registry listings (domain-verified for life.ayushrai.site): [site.ayushrai.life/product and site.ayushrai.life/docs](https://registry.modelcontextprotocol.io/v0/servers?search=site.ayushrai.life).

## Skills

 Official skills for this domain are listed on [skills.sh/ayushrai-hub/LifeOS](https://skills.sh/ayushrai-hub/LifeOS). Install with `npx skills add ayushrai-hub/LifeOS`. Source: [skills/](https://github.com/ayushrai-hub/LifeOS/tree/main/skills) and [skills.md](/skills.md).

## SDK and CLI

 Dedicated pages: [life.ayushrai.site SDK](/sdk) and [life.ayushrai.site CLI](/cli). Source packages live under [packages/life-ayushrai](https://github.com/ayushrai-hub/LifeOS/tree/main/packages/life-ayushrai) (npm + `life-ayushrai` CLI) and [packages/life_ayushrai](https://github.com/ayushrai-hub/LifeOS/tree/main/packages/life_ayushrai) (PyPI). Both set `homepage` to `https://life.ayushrai.site/`. Publish via the GitHub Action `Publish SDK packages` after setting repository secrets `NPM_TOKEN` and `PYPI_TOKEN`.

 The Go SDK is published as a Go module at [`life.ayushrai.site/sdk/go`](/sdk/go) ([source](https://github.com/ayushrai-hub/LifeOS/tree/main/packages/life-go)). The npm and PyPI packages are built and tested in the repository and are published once registry credentials are configured.

```
go get life.ayushrai.site/sdk/go
npm install life-ayushrai
npx life-ayushrai ask "Who is Ayush Rai?"
npx life-ayushrai job "Who is Ayush Rai?" projects
pip install life-ayushrai
life-ayushrai sandbox
```

## Source

 The repository is [ayushrai-hub/LifeOS](https://github.com/ayushrai-hub/LifeOS). Coding agents should read [AGENTS.md](https://github.com/ayushrai-hub/LifeOS/blob/main/AGENTS.md). Agent mode JSON is at [`/?mode=agent`](/?mode=agent).

 [Home](/) · [Auth](/auth) · [Pricing](/pricing) · [Jobs](/developers/jobs) · [llms.txt](/llms.txt)

HTML page: https://life.ayushrai.site/sites/developers
Markdown twin: https://life.ayushrai.site/sites/developers/index.md
