# Autonomous AI notes

`page.json` is the source for `/sites/autonomous-ai`. Build with `npm run build:autonomous-ai` (also runs from `npm run build:collections`).

This page records current work. It is not a claim that a product shipped. Do not invent results, agent counts, or model names beyond what the owner listed.

## Fields

| Field | Required | Notes |
|-------|----------|-------|
| `intro` | yes | What this page is. |
| `workingOn` | yes | What I am actually doing. |
| `statusNote` | no | Limits on claims. |
| `agentNote` | no | How other agents should read this page. |
| `resources` | yes | Official tools in use: `{ title, href, note }`. |
| `related` | no | Portfolio entry ids. |

The generated HTML, markdown, and JSON are public. Agents should prefer `/sites/autonomous-ai/index.md` or `/sites/autonomous-ai/index.json` over scraping the HTML.
