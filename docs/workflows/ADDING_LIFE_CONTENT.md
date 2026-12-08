# Adding work, books, people, and stories

How to add content to the sections added in October 2026. Every path below is in this repository. Anything committed under `knowledge/` is publicly fetchable on the deployed site, so keep private drafts and manuscripts out of the repository.

## Map

| Public URL | Source | How it is built |
|------------|--------|-----------------|
| `/about` | `about/index.html` (+ `about/index.md`) | Hand-written. The "Explore" section is the site map. |
| `/about/story` | `about/story/index.html` (+ `index.md`), facts in `knowledge/person/personal-story.md` | Hand-written |
| `/sites/work` | `knowledge/work/work.json` | `npm run build:collections` |
| `/sites/projects-and-learning` | `knowledge/portfolio/entries.json` | `npm run build:portfolio` (also runs from `build:collections`) |
| `/sites/conferences` | `knowledge/conferences/entries.json` | `npm run build:conferences` (also runs from `build:collections`) |
| `/sites/skills` | `knowledge/skills/catalog.json` | `npm run build:skills` (also runs from `build:collections`). Also writes `index.md` and `index.json` for agents. |
| `/sites/autonomous-ai` | `knowledge/autonomous-ai/page.json` | `npm run build:autonomous-ai` (also runs from `build:collections`). Also writes `index.md` and `index.json` for agents. |
| `/sites/work/public-policy` | `sites/work/public-policy/index.html`, facts in `knowledge/events/gctp-2025.md` | Hand-written |
| `/sites/interests` | `sites/interests/index.html` | Hand-written |
| `/sites/books` | `knowledge/books/books.json` | `npm run build:collections` |
| `/sites/influences` | `knowledge/influences/people.json` | `npm run build:collections` |

Proof of work by role (the `/pow/*` pages and `/gtm`) is canonical on https://www.ayushrai.site/. Those URLs live only in the `pow` list of `knowledge/work/work.json`; hand-written pages link to `/sites/work#proof-of-work` instead. Do not copy their content here or create local POW pages that forward there.

## 1. A Projects & Learning case study

1. Add an object to `knowledge/portfolio/entries.json` (`kind`: product, project, experiment, or ongoing). Fields are in `knowledge/portfolio/README.md`.
2. To embed videos, set `introLoom` (short intro) and `loom` (walkthrough) to a share URL, embed URL, or share id. Omit them until a recording exists; both video sections still render.
3. Run `npm run build:portfolio` (updates `config/seo-pages.json`).
4. Do not invent metrics.

## 1b. A conference log

1. Add an object to `knowledge/conferences/entries.json`. Fields are in `knowledge/conferences/README.md`. Also add a knowledge entity under `knowledge/events/` when the date matters.
2. Fill `sessions`, `guestSessions`, `meetings`, `people`, and `learned` only with notes you actually have. Empty lists keep placeholder copy.
3. Set `introLoom` and `loom` when recordings exist.
4. Run `npm run build:conferences`.
5. Do not invent speakers, meetings, or people.

## 2. A proof-of-work project

1. Add an entry to `knowledge/work/work.json` (fields in `knowledge/work/README.md`).
2. If the project needs a full case study on this site, add it to `knowledge/portfolio/entries.json` (preferred) or copy `templates/pages/project-case-study.html` to `sites/work/<slug>/index.html`, fill only the sections you can support, and set the entry's `href` to `/sites/work/<slug>`.
3. Run `npm run build:collections`.

## 3. A book and its notes

1. Add an entry to `knowledge/books/books.json` (fields in `knowledge/books/README.md`).
2. If you are only reading it now, use `knowledge/reading/currently-reading.json` and `npm run build:reading` instead.
3. Run `npm run build:collections`.

## 4. A person you admire

1. Add an entry to `knowledge/influences/people.json` (fields and rules in `knowledge/influences/README.md`). Facts need `sources`.
2. Run `npm run build:collections`.

## 5. A public-policy case study

1. Record the facts in `knowledge/events/` (copy `knowledge/events/gctp-2025.md`).
2. For a single programme, extend `sites/work/public-policy/index.html`. When there are several, copy it to `sites/work/public-policy/<slug>/index.html` and link each one from the parent page.
3. Add or update the `public-policy` entry in `knowledge/work/work.json`.
4. Never write that a proposal was adopted or implemented without evidence.

## 6. An essay or travel reflection

1. Copy `templates/pages/blog-post.html` to `sites/writing/<slug>/index.html` (essays) or `sites/interests/travel/<slug>/index.html` (travel).
2. Use root-absolute links (`/sites/...`). Relative `../` links break on slashless URLs.
3. Link it from `/sites/writing` or the Travel section of `/sites/interests`. Essays that answer one of the "Questions I keep returning to" should be linked from that list on `/about/story`.

## 7. An ongoing project

Update the "Ongoing projects" section of `sites/interests/index.html` and the matching `ongoing` entry in `knowledge/work/work.json`. Keep "in progress" wording until there is something public. Do not announce dates before they are certain.

## After any hand-written page is added

1. Add it to `config/seo-pages.json` (`file`, `path`, unique `title`, `description`).
2. `npm run build:seo` (meta, collections, homepage, sitemap).
3. Add a markdown twin: `node scripts/build-markdown-twins.js` for pages under `sites/`, then discard twins for pages you did not touch; write `index.md` by hand for pages outside `sites/`.
4. Add the page to `llms.txt` if agents should find it.
5. `npm run qa && npm run check:seo && npm run check:collections`.
