# Traffic classes


 Every response can advertise how this request was classified: agent, human, or other.



 

## Response headers




 - `X-Client-Class`: `agent`, `human`, or `other`

 - `X-Client-Family`: short family label such as `openai`, `anthropic`, `browser`, or `script`



 Classification uses only `Accept`, `User-Agent`, and a few path/format hints. No IP addresses, cookies, or bodies are stored for this counter.


 

 

## API


 [`GET /api/v1/traffic`](/api/v1/traffic) returns aggregate counts and how this request was classified.



```
curl -sS -D- https://life.ayushrai.site/api/v1/traffic | head -n 20
```


 Counts are also sent as Vercel Analytics `client_class` events and as `TRAFFIC_EVENT` lines in Runtime Logs. Set `BLOB_READ_WRITE_TOKEN` on the Vercel project for durable day buckets in Blob storage.


 

 

## Scraping the whole site as text




 - [/site.json](/site.json); structured list of every markdown page

 - [/site.md](/site.md); concatenated corpus (size-capped)

 - Send `Accept: text/markdown` (or a known AI crawler User-Agent) to any HTML URL

 - Or open each page's `index.md` twin



 

 [Developers](/developers/) · [Privacy](/privacy) · [llms.txt](/llms.txt)

HTML page: https://life.ayushrai.site/sites/developers/traffic
Markdown twin: https://life.ayushrai.site/sites/developers/traffic/index.md
