#!/usr/bin/env node
/**
 * Build the Conferences hub and one page per entry.
 *
 * Reads:  knowledge/conferences/entries.json
 * Writes: sites/conferences/index.html
 *         sites/conferences/<id>/index.html
 *         matching index.md twins
 *
 * Flags:  --check   exit 1 if any generated file is stale
 *
 * Schema: knowledge/conferences/README.md
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DATA = "knowledge/conferences/entries.json";
const OUT_DIR = "sites/conferences";
const ORIGIN = "https://life.ayushrai.site";
const OG_IMAGE = `${ORIGIN}/assets/images/portraits/ayush-rai--workspace-2024.jpg`;
const STYLESHEET = "/styles/site.css?v=20261208";
const HUB_PATH = "/sites/conferences";

const DATE_RE = /^(\d{4})(?:-(0[1-9]|1[0-2]))?(?:-(0[1-9]|[12]\d|3[01]))?$/;
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EXTERNAL_RE = /^https?:\/\/\S+$/;
const INTERNAL_RE = /^(\/|#)\S*$/;
const MD_LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ROLES = ["attendee", "speaker", "guest", "organizer", "volunteer"];
const ROLE_LABELS = {
  attendee: "Attendee",
  speaker: "Speaker",
  guest: "Guest",
  organizer: "Organizer",
  volunteer: "Volunteer",
};

function str(v) {
  return typeof v === "string" ? v.trim() : "";
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function relFor(href) {
  return EXTERNAL_RE.test(href) ? ' rel="noopener noreferrer"' : "";
}

function inline(text) {
  return escapeHtml(text).replace(MD_LINK_RE, (_, label, href) => {
    const raw = href.replace(/&amp;/g, "&");
    return `<a href="${href}"${relFor(raw)}>${label}</a>`;
  });
}

function paragraphs(text, indent) {
  return str(text)
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean)
    .map((p) => `${indent}<p>${inline(p)}</p>`)
    .join("\n");
}

function anchor(href, label) {
  return `<a href="${escapeHtml(href)}"${relFor(href)}>${escapeHtml(label)}</a>`;
}

function displayDate(d) {
  const m = DATE_RE.exec(d);
  if (!m) return escapeHtml(d);
  if (m[3]) return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  if (m[2]) return `${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  return m[1];
}

function timeTag(d) {
  return `<time datetime="${escapeHtml(d)}">${displayDate(d)}</time>`;
}

function dateRange(start, end) {
  if (str(start) && str(end) && start !== end) return `${timeTag(start)} to ${timeTag(end)}`;
  if (str(start)) return timeTag(start);
  if (str(end)) return timeTag(end);
  return "";
}

function parseLoom(value) {
  if (value == null || value === "") return null;
  let raw = value;
  let caption = "";
  if (typeof value === "object") {
    raw = value.id || value.url || value.href || "";
    caption = str(value.caption || value.title);
  }
  raw = str(raw);
  if (!raw) return null;
  const fromUrl = raw.match(/loom\.com\/(?:share|embed)\/([a-zA-Z0-9]+)/i);
  const id = fromUrl ? fromUrl[1] : raw;
  if (!/^[a-zA-Z0-9]{16,64}$/.test(id)) return { error: `invalid Loom id "${id}"` };
  return { id, caption };
}

function entryHref(id) {
  return `${HUB_PATH}/${id}`;
}

function makeValidator() {
  const errors = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  const walkStrings = (value, where) => {
    if (typeof value === "string") {
      if (value.includes("\u2014")) err(where, "contains an em dash; use a comma, semicolon, or period");
      for (const m of value.matchAll(MD_LINK_RE)) checkHref(`${where} link`, m[2]);
    } else if (Array.isArray(value)) {
      value.forEach((v, i) => walkStrings(v, `${where}[${i}]`));
    } else if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) walkStrings(v, `${where}.${k}`);
    }
  };
  const checkHref = (where, href, { externalOnly = false } = {}) => {
    if (EXTERNAL_RE.test(href)) return;
    if (!externalOnly && INTERNAL_RE.test(href)) return;
    err(where, `invalid URL "${href}"`);
  };
  return { errors, err, walkStrings, checkHref };
}

function checkNamedList(v, where, items, fields) {
  if (items === undefined) return;
  if (!Array.isArray(items)) return v.err(where, "must be an array");
  items.forEach((item, i) => {
    if (!item || typeof item !== "object") return v.err(`${where}[${i}]`, "must be an object");
    for (const f of fields) {
      if (item[f] !== undefined && typeof item[f] !== "string") v.err(`${where}[${i}].${f}`, "must be a string");
    }
  });
}

function validate(data) {
  const v = makeValidator();
  v.walkStrings(data, "data");
  if (!str(data.updated) || !DATE_RE.test(str(data.updated))) v.err("updated", "must be YYYY-MM-DD");
  if (!str(data.intro)) v.err("intro", "is required");
  const introLoom = parseLoom(data.introLoom);
  if (introLoom && introLoom.error) v.err("introLoom", introLoom.error);
  if (!Array.isArray(data.entries) || !data.entries.length) v.err("entries", "must be a non-empty array");
  const ids = new Set();
  (data.entries || []).forEach((e, i) => {
    const where = `entries[${i}]${e && e.id ? ` (${e.id})` : ""}`;
    if (!e || typeof e !== "object") return v.err(where, "must be an object");
    if (!ID_RE.test(str(e.id))) v.err(where, "id must be kebab-case");
    else if (ids.has(e.id)) v.err(where, "duplicate id");
    ids.add(e.id);
    for (const f of ["title", "summary"]) if (!str(e[f])) v.err(where, `${f} is required`);
    if (!ROLES.includes(e.role)) v.err(where, `role must be one of: ${ROLES.join(", ")}`);
    for (const f of ["start", "end"]) {
      if (e[f] && !DATE_RE.test(str(e[f]))) v.err(`${where}.${f}`, "must be YYYY, YYYY-MM, or YYYY-MM-DD");
    }
    if (str(e.url)) v.checkHref(`${where}.url`, str(e.url), { externalOnly: true });
    checkNamedList(v, `${where}.sessions`, e.sessions, ["title", "speaker", "notes"]);
    checkNamedList(v, `${where}.guestSessions`, e.guestSessions, ["title", "speaker", "notes"]);
    checkNamedList(v, `${where}.meetings`, e.meetings, ["who", "about", "notes"]);
    checkNamedList(v, `${where}.people`, e.people, ["name", "context"]);
    const loom = parseLoom(e.loom);
    if (loom && loom.error) v.err(`${where}.loom`, loom.error);
    const intro = parseLoom(e.introLoom);
    if (intro && intro.error) v.err(`${where}.introLoom`, intro.error);
  });
  return v.errors;
}

function breadcrumbLd(crumbs) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: `${ORIGIN}${c.href === "/" ? "/" : c.href}`,
    })),
  };
}

function shell({ title, description, urlPath, crumbs, graph, source, body, mdHref }) {
  const url = `${ORIGIN}${urlPath}`;
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const ld = JSON.stringify(
    { "@context": "https://schema.org", "@graph": [breadcrumbLd(crumbs), ...graph] },
    null,
    2
  ).replace(/</g, "\\u003c");
  const crumbHtml = crumbs
    .map((c, i) => (i === crumbs.length - 1 ? escapeHtml(c.label) : anchor(c.href, c.label)))
    .join(" / ");
  const alternate = mdHref
    ? `  <link rel="alternate" type="text/markdown" href="${escapeHtml(`${ORIGIN}${mdHref}`)}">\n`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${t}</title>
  <meta name="description" content="${d}">
  <meta name="author" content="Ayush Rai">
  <meta name="theme-color" content="#ffffff">
  <link rel="canonical" href="${url}">
${alternate}  <meta property="og:title" content="${t}">
  <meta property="og:description" content="${d}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${OG_IMAGE}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${t}">
  <meta name="twitter:description" content="${d}">
  <meta name="twitter:image" content="${OG_IMAGE}">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <script>
    (function () {
      try {
        if (localStorage.getItem("theme") === "dark") {
          document.documentElement.setAttribute("data-theme", "dark");
        }
      } catch (e) {}
    })();
  </script>
  <link rel="stylesheet" href="${STYLESHEET}">
  <script type="application/ld+json">
${ld}
  </script>
  <script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
  <!-- Generated by scripts/build-conferences.js from ${source}. Edit the data file and rebuild; do not edit this HTML. -->
  <a class="skip-link" href="#content">Skip to content</a>
  <main id="content" class="page knowledge-page">
    <nav class="section-label" aria-label="Breadcrumb">${crumbHtml}</nav>
${body}
  </main>
  <script src="/scripts/site-chrome.js" defer></script>
</body>
</html>
`;
}

function videoHtml(value, { pending, title, captionFallback }) {
  const loom = parseLoom(value);
  if (!loom || loom.error) {
    return `      <p class="muted loom-pending">${escapeHtml(pending)}</p>`;
  }
  const caption = escapeHtml(loom.caption || captionFallback);
  return `      <figure class="loom">
        <div class="loom-frame">
          <iframe src="https://www.loom.com/embed/${escapeHtml(loom.id)}" title="${escapeHtml(title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>
        </div>
        <figcaption>${caption}</figcaption>
      </figure>`;
}

function namedListHtml(items, empty, line) {
  if (!Array.isArray(items) || !items.length) {
    return `      <p class="muted">${escapeHtml(empty)}</p>`;
  }
  return `      <ul class="work-list">
${items
  .map((item) => `        <li>${line(item)}</li>`)
  .join("\n")}
      </ul>`;
}

function sessionLine(item) {
  const title = str(item.title) || "Untitled session";
  const speaker = str(item.speaker);
  const notes = str(item.notes);
  const bits = [`<p class="work-item__title">${escapeHtml(title)}${speaker ? ` <span class="muted">· ${escapeHtml(speaker)}</span>` : ""}</p>`];
  if (notes) bits.push(`<p>${inline(notes)}</p>`);
  return bits.join("\n          ");
}

function meetingLine(item) {
  const who = str(item.who) || "Meeting";
  const about = str(item.about);
  const notes = str(item.notes);
  const bits = [`<p class="work-item__title">${escapeHtml(who)}${about ? ` <span class="muted">· ${escapeHtml(about)}</span>` : ""}</p>`];
  if (notes) bits.push(`<p>${inline(notes)}</p>`);
  return bits.join("\n          ");
}

function personLine(item) {
  const name = str(item.name) || "Person";
  const context = str(item.context);
  return `<p class="work-item__title">${escapeHtml(name)}${context ? ` <span class="muted">· ${escapeHtml(context)}</span>` : ""}</p>`;
}

function hubDescription() {
  return "Log of conferences Ayush Rai has attended: speaker sessions, guest sessions, meetings, what he learned, and who he met.";
}

function entryDescription(e) {
  return e.summary;
}

function renderHub(data) {
  const body = `    <h1>Conferences</h1>
    <p class="tagline">${inline(data.intro)}</p>
    <nav class="reading-toc" aria-label="On this page">
      <a href="#intro-video">Intro</a>
      <a href="#log">The log</a>
    </nav>

    <section aria-labelledby="intro-video">
      <h2 id="intro-video">Intro</h2>
      <p>A short intro to this log: why I go, how I take notes, and how to read the pages below.</p>
${videoHtml(data.introLoom, {
  pending: "I have not published an intro video for this log yet.",
  title: "Conferences intro",
  captionFallback: "Intro to the conferences log",
})}
    </section>

    <section aria-labelledby="log">
      <h2 id="log">The log</h2>
      <p class="muted">Each conference gets its own page. Empty sections stay empty until I write them.</p>
      <ul class="work-list">
${data.entries
  .map((e) => {
    const meta = [escapeHtml(ROLE_LABELS[e.role] || e.role)];
    const when = dateRange(e.start, e.end);
    if (when) meta.push(when);
    if (str(e.location)) meta.push(escapeHtml(e.location));
    return `        <li class="work-item" id="entry-${e.id}">
          <p class="work-item__title">${anchor(entryHref(e.id), e.title)} <span class="muted">· ${meta.join(" · ")}</span></p>
          <p>${inline(e.summary)}</p>
        </li>`;
  })
  .join("\n")}
      </ul>
    </section>

    <p class="foot"><a href="/">Home</a> · <a href="/sites/speaking">Speaking</a> · <a href="/sites/communities">Communities</a> · <a href="/about">About</a></p>`;

  return shell({
    title: "Conferences; Ayush Rai",
    description: hubDescription(),
    urlPath: HUB_PATH,
    crumbs: [
      { label: "Home", href: "/" },
      { label: "Conferences", href: HUB_PATH },
    ],
    graph: [
      {
        "@type": "CollectionPage",
        "@id": `${ORIGIN}${HUB_PATH}#page`,
        url: `${ORIGIN}${HUB_PATH}`,
        name: "Conferences",
        isPartOf: { "@id": `${ORIGIN}/#website` },
        about: { "@id": `${ORIGIN}/#person` },
        dateModified: str(data.updated),
      },
    ],
    source: DATA,
    mdHref: `${HUB_PATH}/index.md`,
    body,
  });
}

function renderEntry(data, e) {
  const meta = [escapeHtml(ROLE_LABELS[e.role] || e.role)];
  const when = dateRange(e.start, e.end);
  if (when) meta.push(when);
  if (str(e.location)) meta.push(escapeHtml(e.location));
  if (str(e.venue)) meta.push(escapeHtml(e.venue));
  if (str(e.org)) meta.push(escapeHtml(e.org));

  const more = [];
  if (str(e.url)) more.push(anchor(e.url, "Official site"));

  const learnedHtml = str(e.learned)
    ? paragraphs(e.learned, "      ")
    : `      <p class="muted">What I learned will go here once I write it up.</p>`;
  const notesHtml = str(e.notes) ? paragraphs(e.notes, "      ") : "";

  const body = `    <h1>${escapeHtml(e.title)}</h1>
    <p class="tagline">${inline(e.summary)}</p>
    <p class="meta">${meta.join(" · ")}</p>
    <nav class="reading-toc" aria-label="On this page">
      <a href="#intro-video">Intro</a>
      <a href="#walkthrough">Walkthrough</a>
      <a href="#sessions">Speaker sessions</a>
      <a href="#guest-sessions">Guest sessions</a>
      <a href="#meetings">Meetings</a>
      <a href="#people">Who I met</a>
      <a href="#learned">What I learned</a>
    </nav>

    <section aria-labelledby="intro-video">
      <h2 id="intro-video">Intro</h2>
      <p>A short intro to this conference: why I went and what this page covers.</p>
${videoHtml(e.introLoom, {
  pending: "I have not published an intro video for this conference yet.",
  title: `${e.title} intro`,
  captionFallback: `${e.title} intro`,
})}
    </section>

    <section aria-labelledby="walkthrough">
      <h2 id="walkthrough">Walkthrough</h2>
      <p>A recap of the sessions, meetings, and takeaways when I have recorded one.</p>
${videoHtml(e.loom, {
  pending: "I have not published a video from this conference yet.",
  title: `${e.title} walkthrough`,
  captionFallback: `${e.title} recap`,
})}
    </section>

    <section aria-labelledby="sessions">
      <h2 id="sessions">Speaker sessions</h2>
${namedListHtml(e.sessions, "I will log speaker sessions here.", sessionLine)}
    </section>

    <section aria-labelledby="guest-sessions">
      <h2 id="guest-sessions">Guest sessions</h2>
${namedListHtml(e.guestSessions, "I will log guest sessions here.", sessionLine)}
    </section>

    <section aria-labelledby="meetings">
      <h2 id="meetings">Meetings</h2>
${namedListHtml(e.meetings, "I will log meetings here.", meetingLine)}
    </section>

    <section aria-labelledby="people">
      <h2 id="people">Who I met</h2>
${namedListHtml(e.people, "I will log who I met here.", personLine)}
    </section>

    <section aria-labelledby="learned">
      <h2 id="learned">What I learned</h2>
${learnedHtml}
    </section>
${notesHtml ? `\n    <section aria-labelledby="notes">\n      <h2 id="notes">Notes</h2>\n${notesHtml}\n    </section>` : ""}

    <p class="meta">${more.join(" · ")}</p>
    <p class="foot"><a href="${HUB_PATH}">Conferences</a> · <a href="/sites/speaking">Speaking</a> · <a href="/">Home</a></p>`;

  return shell({
    title: `${e.title}; conference log; Ayush Rai`,
    description: entryDescription(e),
    urlPath: entryHref(e.id),
    crumbs: [
      { label: "Home", href: "/" },
      { label: "Conferences", href: HUB_PATH },
      { label: e.title, href: entryHref(e.id) },
    ],
    graph: [
      {
        "@type": "Event",
        "@id": `${ORIGIN}${entryHref(e.id)}#event`,
        url: `${ORIGIN}${entryHref(e.id)}`,
        name: e.title,
        description: e.summary,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        location: str(e.location)
          ? { "@type": "Place", name: str(e.venue) || e.location, address: e.location }
          : undefined,
        startDate: str(e.start) || undefined,
        endDate: str(e.end) || undefined,
        organizer: str(e.org) ? { "@type": "Organization", name: e.org } : undefined,
        sameAs: str(e.url) || undefined,
      },
    ],
    source: DATA,
    mdHref: `${entryHref(e.id)}/index.md`,
    body,
  });
}

function renderHubMarkdown(data) {
  const items = data.entries
    .map((e) => {
      const when = [e.start, e.end].filter(Boolean).join(" to ");
      const place = [e.location, e.venue].filter(Boolean).join("; ");
      const extra = [ROLE_LABELS[e.role] || e.role, when, place].filter(Boolean).join(" · ");
      return `- [${e.title}](${ORIGIN}${entryHref(e.id)}): ${e.summary}${extra ? ` (${extra})` : ""}`;
    })
    .join("\n");
  return `# Conferences

${data.intro}

HTML page: ${ORIGIN}${HUB_PATH}

Intro video: not published yet.

## The log

${items}

Do not invent sessions, meetings, or people. Prefer the conference page over this index.
`;
}

function renderEntryMarkdown(data, e) {
  const bits = [`# ${e.title}`, "", e.summary, "", `Role: ${ROLE_LABELS[e.role] || e.role}`, ""];
  bits.push(`HTML page: ${ORIGIN}${entryHref(e.id)}`, "");
  if (str(e.location)) bits.push(`Location: ${e.location}`, "");
  if (str(e.venue)) bits.push(`Venue: ${e.venue}`, "");
  if (str(e.start) || str(e.end)) bits.push(`Dates: ${[e.start, e.end].filter(Boolean).join(" to ")}`, "");
  if (str(e.url)) bits.push(`Official site: ${e.url}`, "");
  const intro = parseLoom(e.introLoom);
  bits.push(intro && !intro.error ? `Intro: https://www.loom.com/share/${intro.id}` : "Intro: not published yet.", "");
  const loom = parseLoom(e.loom);
  bits.push(loom && !loom.error ? `Walkthrough: https://www.loom.com/share/${loom.id}` : "Walkthrough: not published yet.", "");
  const sessionMd = (items, heading, empty) => {
    bits.push(`## ${heading}`, "");
    if (!items || !items.length) bits.push(empty, "");
    else {
      for (const item of items) {
        const title = str(item.title) || "Untitled session";
        const speaker = str(item.speaker);
        bits.push(`- ${title}${speaker ? ` (${speaker})` : ""}${str(item.notes) ? `: ${item.notes}` : ""}`);
      }
      bits.push("");
    }
  };
  sessionMd(e.sessions, "Speaker sessions", "Not logged yet.");
  sessionMd(e.guestSessions, "Guest sessions", "Not logged yet.");
  bits.push("## Meetings", "");
  if (!e.meetings || !e.meetings.length) bits.push("Not logged yet.", "");
  else {
    for (const m of e.meetings) {
      bits.push(`- ${str(m.who) || "Meeting"}${str(m.about) ? ` (${m.about})` : ""}${str(m.notes) ? `: ${m.notes}` : ""}`);
    }
    bits.push("");
  }
  bits.push("## Who I met", "");
  if (!e.people || !e.people.length) bits.push("Not logged yet.", "");
  else {
    for (const p of e.people) bits.push(`- ${str(p.name)}${str(p.context) ? `: ${p.context}` : ""}`);
    bits.push("");
  }
  bits.push("## What I learned", "", str(e.learned) || "Not written up yet.", "");
  if (str(e.notes)) bits.push("## Notes", "", e.notes, "");
  return bits.join("\n");
}

function upsertSeoPages(data, { check }) {
  const rel = "config/seo-pages.json";
  const configPath = path.join(ROOT, rel);
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const wanted = [
    {
      file: `${OUT_DIR}/index.html`,
      path: HUB_PATH,
      title: "Conferences; Ayush Rai",
      description: hubDescription(),
    },
    ...data.entries.map((e) => ({
      file: `${OUT_DIR}/${e.id}/index.html`,
      path: entryHref(e.id),
      title: `${e.title}; conference log; Ayush Rai`,
      description: entryDescription(e),
    })),
  ];
  const wantedPaths = new Set(wanted.map((p) => p.path));
  const others = (config.pages || []).filter((p) => !String(p.file || "").startsWith(`${OUT_DIR}/`));
  const nextPages = [...others, ...wanted].sort((a, b) => a.path.localeCompare(b.path));
  const next = { ...config, pages: nextPages };
  const serialized = `${JSON.stringify(next, null, 2)}\n`;
  if (check) {
    const missing = wanted.filter((p) => !(config.pages || []).some((x) => x.path === p.path && x.file === p.file));
    if (missing.length) {
      console.error(`${rel} is missing conference pages. Run: npm run build:conferences`);
      return false;
    }
    const extra = (config.pages || []).filter(
      (p) => String(p.file || "").startsWith(`${OUT_DIR}/`) && !wantedPaths.has(p.path)
    );
    if (extra.length) {
      console.error(`${rel} has leftover conference pages. Run: npm run build:conferences`);
      return false;
    }
    console.log(`${rel} lists the conference pages.`);
    return true;
  }
  fs.writeFileSync(configPath, serialized, "utf8");
  console.log(`Updated ${rel}`);
  return true;
}

function writeIfChanged(rel, contents, { check, planned }) {
  const outPath = path.join(ROOT, rel);
  planned.add(rel);
  if (check) {
    const onDisk = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8") : "";
    if (onDisk !== contents) {
      console.error(`${rel} is out of date. Run: npm run build:conferences`);
      return false;
    }
    console.log(`${rel} is up to date.`);
    return true;
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, contents, "utf8");
  console.log(`Wrote ${rel}`);
  return true;
}

function main() {
  const check = process.argv.includes("--check");
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(ROOT, DATA), "utf8"));
  } catch (e) {
    console.error(`Cannot read ${DATA}: ${e.message}`);
    process.exit(1);
  }
  const errors = validate(data);
  if (errors.length) {
    console.error(`Invalid ${DATA}:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  const planned = new Set();
  let ok = true;
  ok = writeIfChanged(path.join(OUT_DIR, "index.html"), renderHub(data), { check, planned }) && ok;
  ok = writeIfChanged(path.join(OUT_DIR, "index.md"), renderHubMarkdown(data), { check, planned }) && ok;
  for (const e of data.entries) {
    ok =
      writeIfChanged(path.join(OUT_DIR, e.id, "index.html"), renderEntry(data, e), { check, planned }) && ok;
    ok =
      writeIfChanged(path.join(OUT_DIR, e.id, "index.md"), renderEntryMarkdown(data, e), { check, planned }) &&
      ok;
  }

  if (!check) {
    const dir = path.join(ROOT, OUT_DIR);
    if (fs.existsSync(dir)) {
      for (const name of fs.readdirSync(dir)) {
        const htmlRel = path.join(OUT_DIR, name, "index.html");
        if (name === "index.html" || name === "index.md") continue;
        const full = path.join(dir, name);
        if (fs.statSync(full).isDirectory() && !planned.has(htmlRel.replace(/\\/g, "/"))) {
          console.warn(`Leftover directory ${path.join(OUT_DIR, name)} is not in entries.json`);
        }
      }
    }
  }

  ok = upsertSeoPages(data, { check }) && ok;
  if (!ok) process.exit(1);
}

main();
