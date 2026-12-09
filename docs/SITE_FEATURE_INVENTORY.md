# Site feature inventory (2026-12-09)

Classification of public navigation and developer surfaces on life.ayushrai.site.

| Item | Audience | Purpose | Status |
|------|----------|---------|--------|
| Homepage `/` | Everyone | Brand, publication doors, ask | Functional |
| Articles `/articles` | Everyone | Markdown publishing index + permanent slugs | Functional (`knowledge/articles/`) |
| Other `/other` | Everyone | Directory of secondary pages kept off the minimal homepage | Functional (`knowledge/other/directory.json`) |
| Links `/links` | Everyone | External websites, booking, GitHub, products, checked profiles | Functional (`knowledge/links/directory.json`) |
| Story `/about/story` | Humans, agents | Background / Seoni / education | Functional; now in door nav + search aliases |
| About `/about` | Everyone | Hub + explore map | Functional |
| Search `/sites/search` | Everyone | Deterministic keyword search | Functional (build-time index, no LLM) |
| Projects & Learning | Everyone | Case studies | Functional |
| Skills `/sites/skills` | Everyone, agents | Skills tied to projects | Functional (+ md/json) |
| Work `/sites/work` | Everyone | Proof-of-work index | Functional |
| Contact `/sites/contact` | Humans | Email, phone, Cal, Instagram, etc. | Functional |
| Resume `/resume` | Recruiters, humans | Canonical ATS resume + PDF | Functional (`knowledge/career/resume/canonical.json`) |
| Developers `/developers/` | Developers, agents | API quickstart | Functional |
| llms.txt | Agents | Discovery index | Functional; Shiksha not claimed live |
| OpenAPI `/openapi.json` | Developers | API contract | Functional (matches `api/` handlers) |
| Auth `/auth.md` | Developers | public-read bearer | Functional |
| Pricing `/pricing` | Developers | Free public-read notes | Functional |
| MCP `/mcp` | Agents | Product + docs MCP | Functional |
| Smithery listing | Agents | External MCP registry card | Functional (external) |
| Jobs API `/api/v1/jobs/` | Developers | 202 + Location poll | Functional |
| Sandbox `/api/v1/sandbox/` | Developers | Zero-auth read | Functional |
| skills.sh | Agents | Installable skills | Functional (external) |
| SDK/CLI packages | Developers | npm / PyPI / Go clients | Source in repo; npm/PyPI publish needs registry tokens |
| Site Source (GitHub) | Developers | LifeOS repository | Functional |
| Ask `/ask` | Agents, homepage form | NLQ over public facts | Functional (API; separate from keyword search) |
| Autonomous AI | Learners, agents | Current exploration notes | Functional; not a shipped product |
| Conferences | Humans | Event logs | Functional |

## Search entry points

- Door: **Search** on homepage
- Chrome: **Search** button (all pages with site chrome)
- Keyboard: `/` opens panel; Esc closes
- Page: `/sites/search?q=…`
- Index: `/sites/search/index.json`
- Tests: `npm run check:search`

## Rules

- Do not advertise live product URLs that return 402 or are marked public-code / synthetic-demo.
- Keyword search never invents pages; missing queries return empty + related suggestions.
