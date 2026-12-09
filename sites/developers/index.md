# life.ayushrai.site API

Developer portal for the free, read-only life.ayushrai.site API. Start with https://life.ayushrai.site/llms.txt and https://life.ayushrai.site/openapi.json.

- MCP: https://life.ayushrai.site/mcp (plugin map https://life.ayushrai.site/mcp.json)
- SDK: https://life.ayushrai.site/sdk
- CLI: https://life.ayushrai.site/cli

The sandbox is `GET /api/v1/sandbox`. It needs no token and writes nothing. `POST /api/v1/jobs` returns HTTP 202 with a `Location` poll URL (`status: pending` until `GET /api/v1/jobs/{id}` returns `completed`). Protected paths return 401 until you follow https://life.ayushrai.site/auth.md. Pricing for these public reads is free: https://life.ayushrai.site/pricing.md.

Self-serve access is free and instant: `POST /oauth/register` (RFC 7591) issues a public `client_id`, and `POST /oauth/token` returns the non-secret bearer `public-read`. Errors are JSON with `error.code`, `error.message`, and `error.hint` (never HTML on API paths). Versioning and deprecation policy: https://life.ayushrai.site/developers/deprecation

Official skills: https://skills.sh/ayushrai-hub/LifeOS (`npx skills add ayushrai-hub/LifeOS`).

SDK and CLI source: https://github.com/ayushrai-hub/LifeOS/tree/main/packages/life-ayushrai (`life-ayushrai`). Python twin: https://github.com/ayushrai-hub/LifeOS/tree/main/packages/life_ayushrai. Publish needs repository secrets `NPM_TOKEN` and `PYPI_TOKEN`.
