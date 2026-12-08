# Skills catalog

`catalog.json` is the source for `/sites/skills`. Build with `npm run build:skills` (also runs from `npm run build:collections`). `npm run check:skills` fails if generated HTML, markdown, or JSON is stale. The public JSON twin is `/sites/skills/index.json`. Agents should prefer markdown or JSON over scraping the HTML.

Rows exist only when a public page or repository can back them. Do not add proficiency scores, years of experience, or tools that only appear as GitHub profile icons.

## Add or update a row

1. Edit `domains[].rows` in `catalog.json`.
2. Point `links` at a case study, work entry, or other public page.
3. Run `npm run build:skills`.

## Fields

| Field | Required | Notes |
|-------|----------|-------|
| `intro` | yes | What this page is. |
| `domains[].id` | yes | kebab-case. |
| `domains[].label` | yes | Visible heading. |
| `domains[].rows[].skill` | yes | Tool, language, or method. |
| `domains[].rows[].docs` | no | Official docs or primary source URL. Verified before adding. |
| `domains[].rows[].application` | yes | Where it shows up. `[label](href)` links allowed. |
| `domains[].rows[].links` | no | Extra `{ label, href }` links rendered in the application column. |
