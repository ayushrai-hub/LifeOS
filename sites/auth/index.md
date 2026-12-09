# Auth


 Free public-read access for the life.ayushrai.site API. Nothing here sells seats or private data.



 

## No token needed


 These work without registration:




 - [GET /ask](/ask?query=Who%20is%20Ayush%20Rai)

 - [GET /api/v1/sandbox](/api/v1/sandbox/)

 - Public HTML and markdown pages, [llms.txt](/llms.txt)



 

 

## Self-serve public-read token


 Protected paths such as `GET /api/v1` return `401` with `WWW-Authenticate` until you register. Registration is free and instant.




 - `POST /oauth/register` (RFC 7591) with a public client body. You get a `client_id`.

 - `POST /oauth/token` to receive the non-secret bearer `public-read`.

 - Call `GET /api/v1` with `Authorization: Bearer public-read`.




```
curl -sS -X POST https://life.ayushrai.site/oauth/register \
 -H 'content-type: application/json' \
 -d '{"client_name":"demo","redirect_uris":["https://example.com/cb"],"token_endpoint_auth_method":"none","grant_types":["client_credentials"]}'

curl -sS -X POST https://life.ayushrai.site/oauth/token \
 -H 'content-type: application/json' \
 -d '{"grant_type":"client_credentials","client_id":"YOUR_CLIENT_ID"}'
```


 Anonymous registration at [`/agent/identity`](/agent/identity) also works. Full machine-readable copy: [auth.md](/auth.md).


 

 

## Next




 - [Developer portal](/developers/)

 - [Pricing](/pricing) (everything listed is free)

 - [OpenAPI JSON](/openapi.json) · [OpenAPI overview](/developers/openapi)

 - [Sandbox](/api/v1/sandbox/)



 

 [Home](/) · [Developers](/developers/) · [auth.md](/auth.md)

HTML page: https://life.ayushrai.site/sites/auth
Markdown twin: https://life.ayushrai.site/sites/auth/index.md
