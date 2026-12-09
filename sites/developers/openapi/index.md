# OpenAPI


 Machine-readable contract for the free, read-only life.ayushrai.site API.


 Browsers that open the raw JSON file see code, not a page. Use this overview, then download the spec when you need it.


 [Download openapi.json](/openapi.json)



 

## Main endpoints




 - `GET /ask` and `POST /ask`; ask a public question

 - `GET /api/v1/sandbox`; zero-auth catalog

 - `POST /api/v1/batch`; up to ten questions at once

 - `POST /api/v1/jobs`; async job (`202` + poll `Location`)

 - `GET /api/v1`; protected catalog (bearer `public-read`)

 - `POST /oauth/register`, `POST /oauth/token`; free self-serve auth



 

 

## Errors


 The spec defines a typed `ErrorResponse` with `error.code`, `error.message`, `error.status`, and `error.hint`. API paths return JSON errors, not HTML.


 

 [Developers](/developers/) · [Auth](/auth) · [Jobs API](/developers/jobs) · [openapi.json](/openapi.json)

HTML page: https://life.ayushrai.site/sites/developers/openapi
Markdown twin: https://life.ayushrai.site/sites/developers/openapi/index.md
