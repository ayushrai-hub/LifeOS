# Projects & Learning portfolio

`entries.json` is the source for `/sites/projects-and-learning` and one page per entry at `/sites/projects-and-learning/<id>`. Build with `npm run build:portfolio` (also runs from `npm run build:collections`). `npm run check:portfolio` fails if generated HTML or markdown is stale.

This index holds the case-study copy, intro video, Loom walkthrough, stack, and status. `/sites/work` remains the proof-of-work index. `/sites/projects`, `/sites/products`, and `/sites/learning` stay as they are and link here.

## Add or update an entry

1. Add or edit an object in `entries`.
2. Set `introLoom` for a short intro and `loom` for the walkthrough (share URL, embed URL, or share id). Omit them or use `null` until recordings exist; both video sections still render.
3. Set hub-level `introLoom` for a personal intro on the Projects and Learning index.
4. Run `npm run build:portfolio`. The builder writes the pages and updates `config/seo-pages.json`.

Do not invent metrics, user counts, or employer impact. Leave a field out rather than filling it with guesswork.

Hub-level `introLoom` is optional and uses the same Loom URL rules as an entry.

## Entry fields

| Field | Required | Notes |
|-------|----------|-------|
| `id` | yes | kebab-case. Becomes `/sites/projects-and-learning/<id>`. |
| `kind` | yes | One of the `kinds[].id` values: `product`, `project`, `experiment`, `ongoing`. |
| `title` | yes | |
| `summary` | yes | One or two sentences. |
| `status` | yes | A key of `statuses`. |
| `problem` | no | What was missing or broken. |
| `built` | no | What exists now. |
| `approach` | no | How the problem was approached and which decisions were made. |
| `howItWorks` | no | What happens behind the scenes. |
| `contributions` | no | What I did. |
| `learned` | no | What I would keep or change. |
| `next` | no | What I plan to improve. |
| `stack` | no | Array of short tool names. |
| `introLoom` | no | Short intro video. Same URL rules as `loom`. |
| `loom` | no | Walkthrough. Share URL, embed URL, or id. Invalid values fail the build. |
| `links` | no | `[{ "label": "GitHub", "href": "https://..." }]`. |
| `date` | no | `YYYY`, `YYYY-MM`, or `YYYY-MM-DD`. |
| `role` | no | Short and factual. |
| `related` | no | Other entry ids. |
| `featured` | no | `true` lists it under "Start here". |
| `canonical` | no | Existing page on this site if one already holds the same facts. |

## Learning items

`learning[]` is the research and practice list on the hub, not a case-study page.

| Field | Required | Notes |
|-------|----------|-------|
| `id` | yes | kebab-case, unique among learning items. |
| `title` | yes | |
| `stage` | yes | Exploring, Learning, Practicing, or Applying. |
| `summary` | yes | |
| `tools` | no | Array of strings. |
| `related` | no | Portfolio entry ids. |
| `href` | no | Extra page (domain, learning index, and so on). |
