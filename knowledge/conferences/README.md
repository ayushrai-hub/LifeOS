# Conferences log

`entries.json` is the source for `/sites/conferences` and one page per conference at `/sites/conferences/<id>`. Build with `npm run build:conferences` (also runs from `npm run build:collections`). `npm run check:conferences` fails if generated HTML or markdown is stale.

This is an attendance log: speaker sessions, guest sessions, meetings, who I met, and what I learned. It is not a claim that I spoke unless `role` says so.

## Add or update an entry

1. Add or edit an object in `entries`.
2. Set `loom` for a recap video and `introLoom` for a short intro. Omit them or use `null` until recordings exist; the video sections still render.
3. Set hub-level `introLoom` for a personal intro on the Conferences index.
4. Run `npm run build:conferences`. The builder writes the pages and updates `config/seo-pages.json`.

Do not invent sessions, people, or meeting notes. Leave a list empty rather than filling it with guesswork. Official venue and dates may come from the conference site; attendance and personal notes come from the owner.

## Hub fields

| Field | Required | Notes |
|-------|----------|-------|
| `intro` | yes | What this log is. |
| `introLoom` | no | Personal intro on the index. Same URL rules as `loom`. |
| `entries` | yes | Non-empty once the first conference is recorded. |

## Entry fields

| Field | Required | Notes |
|-------|----------|-------|
| `id` | yes | kebab-case. Becomes `/sites/conferences/<id>`. |
| `title` | yes | |
| `summary` | yes | One or two sentences. |
| `role` | yes | `attendee`, `speaker`, `guest`, `organizer`, or `volunteer`. |
| `url` | no | Official conference site. |
| `org` | no | Organizer, if published. |
| `location` | no | City and country. |
| `venue` | no | Building or campus, if published. |
| `start` | no | `YYYY`, `YYYY-MM`, or `YYYY-MM-DD`. |
| `end` | no | Same shape as `start`. |
| `sessions` | no | Speaker sessions I attended: `{ title, speaker, notes }`. |
| `guestSessions` | no | Guest or special sessions: `{ title, speaker, notes }`. |
| `meetings` | no | `{ who, about, notes }`. |
| `people` | no | `{ name, context }`. |
| `learned` | no | What I took away. |
| `notes` | no | Anything else that belongs in the log. |
| `introLoom` | no | Short intro for this event. |
| `loom` | no | Recap walkthrough. Share URL, embed URL, or id. |
