# Jobs API


 `/api/v1/jobs` answers up to ten public questions as an async job. Nothing is written; the job id encodes the queries.


 Opening the raw endpoint in a browser shows JSON. This page is the human guide.



 

## Create



```
curl -i -X POST https://life.ayushrai.site/api/v1/jobs/ \
 -H 'content-type: application/json' \
 -d '{"queries":["Who is Ayush Rai?","projects"]}'
```


 Response: `202 Accepted`, a `Location` header, `Retry-After: 1`, and a body with `job_id`, `status: "pending"`, and poll URLs.


 

 

## Poll



```
curl https://life.ayushrai.site/api/v1/jobs/{job_id}
```


 Response: `200` with `status: "completed"` and one result per query. Unknown ids return `404` JSON.


 

 

## Try without a client




 - [GET /api/v1/jobs](/api/v1/jobs) (JSON pattern map)

 - [Sandbox](/api/v1/sandbox/) (zero-auth catalog)

 - [Ask](/ask?query=Who%20is%20Ayush%20Rai) (sync answer)



 

 [Developers](/developers/) · [OpenAPI overview](/developers/openapi) · [jobs.md](/api/v1/jobs.md)

HTML page: https://life.ayushrai.site/sites/developers/jobs
Markdown twin: https://life.ayushrai.site/sites/developers/jobs/index.md
