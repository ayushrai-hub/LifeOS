# Performance and security notes (LifeOS)

Architecture: static HTML under `sites/`, generated from `knowledge/`, served on Vercel with Edge middleware (`middleware.js`) and small Node `api/` handlers. There is no application database for the public site.

## Baseline (production, 2026-12-08, warm edge, BOM)

| Resource | Transfer | Notes |
|----------|----------|-------|
| Homepage HTML | ~17 KB | TTFB ~140 ms warm |
| `styles/site.css` | ~16 KB | Query-versioned |
| Hero JPEG (legacy) | 134 KB | Replaced on homepage by WebP srcset |
| Hero WebP 800w | ~20 KB | Primary mobile LCP candidate |
| `site-chrome.js` | ~5 KB | Deferred theme toggle |

Targets for a personal knowledge site at tens of thousands of visitors: keep HTML under ~50 KB gzipped per page, hero under ~40 KB on mobile, first paint without waiting on third-party JS beyond deferred Insights.

## What we optimise (and what we do not)

Do:

- Serve static HTML first; regenerate offline via `npm run build:*`.
- Long-cache immutable `/assets/` (content-addressed filenames / rare renames).
- Responsive WebP for the homepage hero; keep full JPEG for Open Graph.
- Security headers: nosniff, frame options, Referrer-Policy, Permissions-Policy, CSP.
- Soft RateLimit headers on API responses; sandbox remains public-read.

Do not (without a measured need):

- Add Redis, queues, or a second framework runtime.
- Hydrate a SPA over the reading pages.
- Service workers that can stale-cache agent discovery files incorrectly.
- Collect precise location, device IDs, or advertising fingerprints.

## Security headers

Configured in `vercel.json` for all routes. CSP allows same-origin assets, deferred Vercel Insights beacons, and Loom embeds used on case studies. Forms stay same-origin. `frame-ancestors 'self'` complements `X-Frame-Options`.

Secrets stay in Vercel env for API/auth only. Never commit `.env` or tokens. Public pages may list only contact channels already published by the owner.

## Privacy and request metadata

- Theme preference: `localStorage` key `theme` only.
- Vercel Web Analytics (`/_vercel/insights/script.js`): first-party, deferred, no advertising cookies. Documented on `/privacy`.
- API handlers emit structured JSON errors without stack traces.
- Soft rate-limit headers advertise 120 requests / 60s; hard enforcement for abuse is platform Firewall / WAF, not a shared Redis counter.

## Verification

```bash
npm run qa
npm run check:seo
npm run check:collections
curl -sI https://life.ayushrai.site/ | grep -iE 'content-security|permissions-policy|cache-control|strict-transport'
```

After deploy, re-check LCP on mobile with WebPageTest or Lighthouse against `/` and one case-study page. Compare cold vs warm cache separately.
