#!/usr/bin/env node
/**
 * Build the Projects & Learning hub and one page per entry.
 *
 * Reads:  knowledge/portfolio/entries.json
 * Writes: sites/projects-and-learning/index.html
 *         sites/projects-and-learning/<id>/index.html
 *         matching index.md twins
 *
 * Flags:  --check   exit 1 if any generated file is stale
 *
 * Schema: knowledge/portfolio/README.md
 */
const fs = require("fs");
const path = require("path");
const { parseLoom, loomFigureHtml } = require("./lib/loom");

const ROOT = path.resolve(__dirname, "..");
const DATA = "knowledge/portfolio/entries.json";
const OUT_DIR = "sites/projects-and-learning";
const ORIGIN = "https://life.ayushrai.site";
const OG_IMAGE = `${ORIGIN}/assets/images/portraits/ayush-rai--workspace-2024.jpg`;
const STYLESHEET = "/styles/site.css?v=20261209pub";
const HUB_PATH = "/sites/projects-and-learning";

const DATE_RE = /^(\d{4})(?:-(0[1-9]|1[0-2]))?(?:-(0[1-9]|[12]\d|3[01]))?$/;
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EXTERNAL_RE = /^https?:\/\/\S+$/;
const INTERNAL_RE = /^(\/|#)\S*$/;
const MD_LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const KINDS = ["product", "project", "experiment", "ongoing"];
const LEARNING_STAGES = ["Exploring", "Learning", "Practicing", "Applying"];
const STATUS_LABELS = {
  live: "Live",
  "public-code": "Public code",
  "synthetic-demo": "Synthetic demo",
  completed: "Completed",
  "in-progress": "In progress",
};
/** Official docs for stack labels. Only verified primary sources. */
const STACK_DOCS = {
  Python: "https://docs.python.org/3/",
  FastAPI: "https://fastapi.tiangolo.com/",
  LangGraph: "https://docs.langchain.com/oss/python/langgraph/overview",
  Qdrant: "https://qdrant.tech/documentation/",
  MongoDB: "https://www.mongodb.com/docs/",
  SQLite: "https://sqlite.org/docs.html",
  Flask: "https://flask.palletsprojects.com/",
  Jinja2: "https://jinja.palletsprojects.com/",
  Bootstrap: "https://getbootstrap.com/docs/5.3/",
  Streamlit: "https://docs.streamlit.io/",
  Docker: "https://docs.docker.com/",
  Ollama: "https://ollama.com/",
  ChromaDB: "https://docs.trychroma.com/",
  React: "https://react.dev/",
  TypeScript: "https://www.typescriptlang.org/",
  Vite: "https://vitejs.dev/",
  "Tailwind CSS": "https://tailwindcss.com/docs",
  Vercel: "https://vercel.com/docs",
  Shell: "https://www.gnu.org/software/bash/manual/",
};
const PROSE_FIELDS = [
  { key: "problem", id: "problem", heading: "The problem" },
  { key: "built", id: "built", heading: "What exists" },
  { key: "approach", id: "approach", heading: "Approach and decisions" },
  { key: "howItWorks", id: "how-it-works", heading: "How the system works" },
  { key: "contributions", id: "contributions", heading: "What I did" },
  { key: "learned", id: "learned", heading: "What I learned" },
  { key: "next", id: "next", heading: "Current state and next" },
];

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

function statusLabel(id) {
  return STATUS_LABELS[id] || id.replace(/-/g, " ");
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
  const checkLinks = (where, links) => {
    if (links === undefined) return;
    if (!Array.isArray(links)) return err(where, "must be an array of { label, href }");
    links.forEach((l, i) => {
      if (!l || !str(l.label) || !str(l.href)) return err(`${where}[${i}]`, "needs label and href");
      checkHref(`${where}[${i}]`, str(l.href));
    });
  };
  return { errors, err, walkStrings, checkHref, checkLinks };
}

function validate(data) {
  const v = makeValidator();
  v.walkStrings(data, "data");
  if (!str(data.updated) || !DATE_RE.test(str(data.updated))) v.err("updated", "must be YYYY-MM-DD");
  if (!str(data.intro)) v.err("intro", "is required");
  const statuses = data.statuses && typeof data.statuses === "object" ? data.statuses : {};
  if (!Object.keys(statuses).length) v.err("statuses", "must map status ids to a meaning");
  const kinds = Array.isArray(data.kinds) ? data.kinds : [];
  const kindIds = new Set();
  kinds.forEach((k, i) => {
    if (!k || !KINDS.includes(k.id)) return v.err(`kinds[${i}]`, `id must be one of: ${KINDS.join(", ")}`);
    if (!str(k.label)) v.err(`kinds[${i}]`, "label is required");
    kindIds.add(k.id);
  });
  if (!Array.isArray(data.entries) || !data.entries.length) v.err("entries", "must be a non-empty array");
  const ids = new Set();
  (data.entries || []).forEach((e, i) => {
    const where = `entries[${i}]${e && e.id ? ` (${e.id})` : ""}`;
    if (!e || typeof e !== "object") return v.err(where, "must be an object");
    if (!ID_RE.test(str(e.id))) v.err(where, "id must be kebab-case");
    else if (ids.has(e.id)) v.err(where, "duplicate id");
    ids.add(e.id);
    for (const f of ["title", "summary"]) if (!str(e[f])) v.err(where, `${f} is required`);
    if (!kindIds.has(e.kind)) v.err(where, `kind must be one of: ${[...kindIds].join(", ")}`);
    if (!statuses[e.status]) v.err(where, `status must be one of: ${Object.keys(statuses).join(", ")}`);
    if (e.date && !DATE_RE.test(str(e.date))) v.err(`${where}.date`, "must be YYYY, YYYY-MM, or YYYY-MM-DD");
    if (e.stack !== undefined && !(Array.isArray(e.stack) && e.stack.every((x) => typeof x === "string")))
      v.err(where, "stack must be an array of strings");
    if (str(e.canonical)) v.checkHref(`${where}.canonical`, str(e.canonical));
    v.checkLinks(`${where}.links`, e.links);
    const loom = parseLoom(e.loom);
    if (loom && loom.error) v.err(`${where}.loom`, loom.error);
    const introLoom = parseLoom(e.introLoom);
    if (introLoom && introLoom.error) v.err(`${where}.introLoom`, introLoom.error);
  });
  const hubIntro = parseLoom(data.introLoom);
  if (hubIntro && hubIntro.error) v.err("introLoom", hubIntro.error);
  (data.entries || []).forEach((e, i) => {
    for (const id of e.related || []) {
      if (!ids.has(id)) v.err(`entries[${i}] (${e.id})`, `related id "${id}" does not match any entry`);
    }
  });
  const learningIds = new Set();
  (data.learning || []).forEach((item, i) => {
    const where = `learning[${i}]${item && item.id ? ` (${item.id})` : ""}`;
    if (!item || typeof item !== "object") return v.err(where, "must be an object");
    if (!ID_RE.test(str(item.id))) v.err(where, "id must be kebab-case");
    else if (learningIds.has(item.id)) v.err(where, "duplicate id");
    learningIds.add(item.id);
    for (const f of ["title", "summary"]) if (!str(item[f])) v.err(where, `${f} is required`);
    if (!LEARNING_STAGES.includes(item.stage))
      v.err(where, `stage must be one of: ${LEARNING_STAGES.join(", ")}`);
    if (item.tools !== undefined && !(Array.isArray(item.tools) && item.tools.every((x) => typeof x === "string")))
      v.err(where, "tools must be an array of strings");
    if (str(item.href)) v.checkHref(`${where}.href`, str(item.href));
    for (const id of item.related || []) {
      if (!ids.has(id)) v.err(where, `related id "${id}" does not match any entry`);
    }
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
  <!-- Generated by scripts/build-portfolio.js from ${source}. Edit the data file and rebuild; do not edit this HTML. -->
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
  return loomFigureHtml(value, { pending, title, captionFallback });
}

function workflowStrip(e) {
  const steps = [
    str(e.problem) && "Problem",
    str(e.approach) && "Approach",
    str(e.howItWorks) && "System",
    (e.stack || []).length && "Stack",
    str(e.learned) && "Lessons",
    str(e.next) && "Next",
  ].filter(Boolean);
  if (steps.length < 3) return "";
  return `    <p class="workflow-strip" aria-label="Engineering path for this case study">${steps
    .map((s, i) => (i ? `<span class="arrow" aria-hidden="true">→</span><span>${escapeHtml(s)}</span>` : `<span>${escapeHtml(s)}</span>`))
    .join("")}</p>`;
}

function renderEntryItem(e) {
  const i = "          ";
  const meta = [escapeHtml(statusLabel(e.status))];
  if (str(e.date)) meta.push(timeTag(str(e.date)));
  return `        <li class="work-item" id="entry-${e.id}">
${i}<p class="work-item__title">${anchor(entryHref(e.id), e.title)} <span class="muted">· ${meta.join(" · ")}</span></p>
${i}<p>${inline(e.summary)}</p>
        </li>`;
}

function renderHub(data) {
  const byKind = new Map(data.kinds.map((k) => [k.id, []]));
  for (const e of data.entries) byKind.get(e.kind).push(e);
  const filled = data.kinds.filter((k) => (byKind.get(k.id) || []).length);
  const featured = data.entries.filter((e) => e.featured);
  const learning = data.learning || [];

  const toc = [
    `<a href="#intro-video">Intro</a>`,
    ...filled.map((k) => `<a href="#${k.id}">${escapeHtml(k.label)}</a>`),
    ...(learning.length ? [`<a href="#learning">Learning and research</a>`] : []),
  ].join("\n      ");

  const introHtml = `
    <section aria-labelledby="intro-video">
      <h2 id="intro-video">Intro</h2>
      <p>A short intro to this page: what I build, how I talk about it, and how to read the case studies.</p>
${videoHtml(data.introLoom, {
  pending: "I have not published an intro video for this page yet.",
  title: "Projects and Learning intro",
  captionFallback: "Intro to Projects and Learning",
})}
    </section>`;

  const featuredHtml = featured.length
    ? `
    <section aria-labelledby="start-here">
      <h2 id="start-here">Start here</h2>
      <ul class="home-list">
${featured
  .map(
    (e) =>
      `        <li><a href="${entryHref(e.id)}">${escapeHtml(e.title)}</a> <span class="muted">; ${escapeHtml(
        data.kinds.find((k) => k.id === e.kind).label
      )}</span></li>`
  )
  .join("\n")}
      </ul>
    </section>`
    : "";

  const sections = filled
    .map((k) => {
      const items = byKind.get(k.id);
      return `
    <section aria-labelledby="${k.id}">
      <h2 id="${k.id}">${escapeHtml(k.label)}</h2>${str(k.description) ? `\n      <p class="muted">${inline(k.description)}</p>` : ""}
      <ul class="work-list">
${items.map(renderEntryItem).join("\n")}
      </ul>
    </section>`;
    })
    .join("\n");

  const learningHtml = learning.length
    ? `
    <section aria-labelledby="learning">
      <h2 id="learning">Learning and research</h2>
      <p class="muted">What I am studying, exploring, and researching. Stages only move when public evidence exists. A longer record lives on <a href="/sites/learning">Learning</a> and <a href="/sites/research">Research</a>.</p>
      <ul class="work-list">
${learning
  .map((item) => {
    const related = (item.related || [])
      .map((id) => data.entries.find((e) => e.id === id))
      .filter(Boolean)
      .map((e) => anchor(entryHref(e.id), e.title));
    const tools = (item.tools || []).map(escapeHtml).join(", ");
    const extras = [];
    if (tools) extras.push(`Tools: ${tools}`);
    if (related.length) extras.push(`Related: ${related.join(", ")}`);
    if (str(item.href)) extras.push(anchor(item.href, "Notes"));
    return `        <li class="work-item" id="learn-${item.id}">
          <p class="work-item__title">${escapeHtml(item.title)} <span class="muted">· ${escapeHtml(item.stage)}</span></p>
          <p>${inline(item.summary)}</p>${extras.length ? `\n          <p class="meta">${extras.join(" · ")}</p>` : ""}
        </li>`;
  })
  .join("\n")}
      </ul>
    </section>`
    : "";

  const legend = Object.entries(data.statuses)
    .filter(([id]) => data.entries.some((e) => e.status === id))
    .map(([id, meaning]) => `        <div><dt>${escapeHtml(statusLabel(id))}</dt><dd>${inline(meaning)}</dd></div>`)
    .join("\n");

  const body = `    <h1>Projects &amp; Learning</h1>
    <p class="tagline">What I have built, what I am building, and what I am learning.</p>
${paragraphs(data.intro, "    ")}
    <p class="meta">Last updated ${timeTag(str(data.updated))}. Proof of work by role still lives on <a href="/sites/work">Work</a>.</p>
    <nav class="reading-toc" aria-label="On this page">
      ${toc}
    </nav>
${introHtml}
${featuredHtml}
${sections}
${learningHtml}

    <section aria-labelledby="status-labels">
      <h2 id="status-labels">How to read the labels</h2>
      <dl class="work-legend">
${legend}
      </dl>
      <p>Metrics appear only where the linked page can back them. A public repository means the code is public, not that the product is finished.</p>
    </section>

    <p class="foot"><a href="/">Home</a> · <a href="/sites/work">Work</a> · <a href="/sites/conferences">Conferences</a> · <a href="/sites/projects">Projects</a> · <a href="/sites/products">Products</a> · <a href="/sites/learning">Learning</a></p>`;

  return shell({
    title: "Projects and Learning; Ayush Rai",
    description: hubDescription(),
    urlPath: HUB_PATH,
    crumbs: [
      { label: "Home", href: "/" },
      { label: "Projects & Learning", href: HUB_PATH },
    ],
    graph: [
      {
        "@type": "CollectionPage",
        "@id": `${ORIGIN}${HUB_PATH}#page`,
        url: `${ORIGIN}${HUB_PATH}`,
        name: "Projects & Learning",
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
  const kind = data.kinds.find((k) => k.id === e.kind);
  const meta = [escapeHtml(statusLabel(e.status))];
  if (str(e.date)) meta.push(timeTag(str(e.date)));
  if (str(e.role)) meta.push(escapeHtml(e.role));
  if (kind) meta.push(escapeHtml(kind.label.replace(/s$/, "")));

  const tocLinks = [
    `<a href="#intro-video">Intro</a>`,
    `<a href="#walkthrough">Walkthrough</a>`,
    ...PROSE_FIELDS.filter((f) => str(e[f.key])).map((f) => `<a href="#${f.id}">${escapeHtml(f.heading)}</a>`),
    ...((e.stack || []).length ? [`<a href="#stack">Stack</a>`] : []),
  ].join("\n      ");

  const prose = PROSE_FIELDS.filter((f) => str(e[f.key]))
    .map(
      (f) => `
    <section aria-labelledby="${f.id}">
      <h2 id="${f.id}">${escapeHtml(f.heading)}</h2>
${paragraphs(e[f.key], "      ")}
    </section>`
    )
    .join("\n");

  const stackHtml = (e.stack || []).length
    ? `
    <section aria-labelledby="stack">
      <h2 id="stack">Stack</h2>
      <ul class="stack-list">
${e.stack
  .map((t) => {
    const docs = STACK_DOCS[t];
    return docs
      ? `        <li><a href="${escapeHtml(docs)}" rel="noopener noreferrer">${escapeHtml(t)}</a></li>`
      : `        <li>${escapeHtml(t)}</li>`;
  })
  .join("\n")}
      </ul>
    </section>`
    : "";

  const related = (e.related || [])
    .map((id) => data.entries.find((x) => x.id === id))
    .filter(Boolean)
    .map((r) => anchor(entryHref(r.id), r.title));
  const extraLinks = (e.links || []).map((l) => anchor(l.href, l.label));
  if (str(e.canonical)) extraLinks.unshift(anchor(e.canonical, "Existing page on this site"));
  const more = [...extraLinks, ...(related.length ? [`Related: ${related.join(", ")}`] : [])];

  const body = `    <p class="kicker">${escapeHtml(kind ? kind.label.replace(/s$/, "") : "Case study")}</p>
    <h1>${escapeHtml(e.title)}</h1>
    <p class="tagline">${inline(e.summary)}</p>
    <p class="meta">${meta.join(" · ")}</p>
${workflowStrip(e)}
    <nav class="reading-toc" aria-label="On this page">
      ${tocLinks}
    </nav>

    <section aria-labelledby="intro-video">
      <h2 id="intro-video">Intro</h2>
      <p>A short intro to this project: what it is and why it exists. Watch only when a recording is published below.</p>
${videoHtml(e.introLoom, {
  pending: "I have not published an intro video for this one yet.",
  title: `${e.title} intro`,
  captionFallback: `${e.title} intro`,
})}
    </section>

    <section aria-labelledby="walkthrough">
      <h2 id="walkthrough">Walkthrough</h2>
      <p>Talk-through of what I built and why: the problem, technical decisions, how the system works, and what I would change.</p>
${videoHtml(e.loom, {
  pending:
    "I have not published a walkthrough video for this one yet. When I do, it will cover what I built and why, the problem, the approach, how the system works, and what I would change.",
  title: `${e.title} walkthrough`,
  captionFallback: `${e.title} walkthrough`,
})}
    </section>
${prose}
${stackHtml}

    <aside class="related-panel" aria-labelledby="continue">
      <h2 id="continue">Continue</h2>
      <ul class="related-links">
        <li><a href="${HUB_PATH}">All projects and learning</a></li>
        <li><a href="/sites/skills">Skills map</a></li>
        <li><a href="/articles">Articles</a></li>
        <li><a href="/sites/work">Work index</a></li>
      </ul>
      ${more.length ? `<p class="meta">${more.join(" · ")}</p>` : ""}
    </aside>
    <p class="foot"><a href="${HUB_PATH}">Projects &amp; Learning</a> · <a href="/">Home</a></p>`;

  return shell({
    title: `${e.title}; case study; Ayush Rai`,
    description: entryDescription(e),
    urlPath: entryHref(e.id),
    crumbs: [
      { label: "Home", href: "/" },
      { label: "Projects & Learning", href: HUB_PATH },
      { label: e.title, href: entryHref(e.id) },
    ],
    graph: [
      {
        "@type": "TechArticle",
        "@id": `${ORIGIN}${entryHref(e.id)}#page`,
        url: `${ORIGIN}${entryHref(e.id)}`,
        name: e.title,
        headline: e.title,
        description: e.summary,
        author: { "@id": `${ORIGIN}/#person` },
        isPartOf: { "@id": `${ORIGIN}/#website` },
        dateModified: str(data.updated),
      },
    ],
    source: DATA,
    mdHref: `${entryHref(e.id)}/index.md`,
    body,
  });
}

function renderHubMarkdown(data) {
  const filled = data.kinds.filter((k) => data.entries.some((e) => e.kind === k.id));
  const kindBlocks = filled
    .map((k) => {
      const items = data.entries
        .filter((e) => e.kind === k.id)
        .map((e) => `- [${e.title}](${ORIGIN}${entryHref(e.id)}): ${e.summary}`)
        .join("\n");
      return `## ${k.label}\n\n${k.description ? `${k.description}\n\n` : ""}${items}`;
    })
    .join("\n\n");
  const learning = (data.learning || [])
    .map((item) => `- ${item.title} (${item.stage}): ${item.summary}`)
    .join("\n");
  const hubIntro = parseLoom(data.introLoom);
  const introLine =
    hubIntro && !hubIntro.error
      ? `Intro video: https://www.loom.com/share/${hubIntro.id}`
      : "Intro video: not published yet.";
  return `# Projects & Learning

${data.intro}

HTML page: ${ORIGIN}${HUB_PATH}

${introLine}

${kindBlocks}

## Learning and research

${learning}

Do not invent metrics. Prefer the case-study page over this index.
`;
}

function renderEntryMarkdown(data, e) {
  const bits = [`# ${e.title}`, "", e.summary, "", `Status: ${statusLabel(e.status)}`, ""];
  bits.push(`HTML page: ${ORIGIN}${entryHref(e.id)}`, "");
  const intro = parseLoom(e.introLoom);
  if (intro && !intro.error) bits.push(`Intro: https://www.loom.com/share/${intro.id}`, "");
  else bits.push("Intro: not published yet.", "");
  const loom = parseLoom(e.loom);
  if (loom && !loom.error) bits.push(`Walkthrough: https://www.loom.com/share/${loom.id}`, "");
  else bits.push("Walkthrough: not published yet.", "");
  for (const f of PROSE_FIELDS) {
    if (str(e[f.key])) bits.push(`## ${f.heading}`, "", e[f.key], "");
  }
  if ((e.stack || []).length) {
    bits.push(
      "## Stack",
      "",
      e.stack.map((t) => (STACK_DOCS[t] ? `- [${t}](${STACK_DOCS[t]})` : `- ${t}`)).join("\n"),
      ""
    );
  }
  if ((e.links || []).length) {
    bits.push("## Links", "", e.links.map((l) => `- [${l.label}](${l.href})`).join("\n"), "");
  }
  return bits.join("\n");
}

function hubDescription() {
  return "Living engineering portfolio of Ayush Rai: products, projects, experiments, ongoing work, and what he is learning, with case studies and walkthroughs.";
}

function entryDescription(e) {
  return e.summary;
}

function upsertSeoPages(data, { check }) {
  const rel = "config/seo-pages.json";
  const configPath = path.join(ROOT, rel);
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const wanted = [
    {
      file: `${OUT_DIR}/index.html`,
      path: HUB_PATH,
      title: "Projects and Learning; Ayush Rai",
      description: hubDescription(),
    },
    ...data.entries.map((e) => ({
      file: `${OUT_DIR}/${e.id}/index.html`,
      path: entryHref(e.id),
      title: `${e.title}; case study; Ayush Rai`,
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
      console.error(`${rel} is missing portfolio pages. Run: npm run build:portfolio`);
      return false;
    }
    const extra = (config.pages || []).filter(
      (p) => String(p.file || "").startsWith(`${OUT_DIR}/`) && !wantedPaths.has(p.path)
    );
    if (extra.length) {
      console.error(`${rel} has leftover portfolio pages. Run: npm run build:portfolio`);
      return false;
    }
    console.log(`${rel} lists the portfolio pages.`);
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
      console.error(`${rel} is out of date. Run: npm run build:portfolio`);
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
  ok =
    writeIfChanged(path.join(OUT_DIR, "index.html"), renderHub(data), { check, planned }) && ok;
  ok =
    writeIfChanged(path.join(OUT_DIR, "index.md"), renderHubMarkdown(data), { check, planned }) && ok;
  for (const e of data.entries) {
    ok =
      writeIfChanged(path.join(OUT_DIR, e.id, "index.html"), renderEntry(data, e), { check, planned }) &&
      ok;
    ok =
      writeIfChanged(path.join(OUT_DIR, e.id, "index.md"), renderEntryMarkdown(data, e), { check, planned }) &&
      ok;
  }

  if (!check) {
    const dir = path.join(ROOT, OUT_DIR);
    for (const name of fs.readdirSync(dir)) {
      const htmlRel = path.join(OUT_DIR, name, "index.html");
      if (name === "index.html" || name === "index.md") continue;
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory() && !planned.has(htmlRel.replace(/\\/g, "/"))) {
        console.warn(`Leftover directory ${path.join(OUT_DIR, name)} is not in entries.json`);
      }
    }
  }

  ok = upsertSeoPages(data, { check }) && ok;

  if (!ok) process.exit(1);
}

main();
