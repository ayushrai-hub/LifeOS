#!/usr/bin/env node
/**
 * Build the Autonomous AI notes page.
 *
 * Reads:  knowledge/autonomous-ai/page.json
 * Writes: sites/autonomous-ai/index.html
 *         sites/autonomous-ai/index.md
 *         sites/autonomous-ai/index.json
 *
 * Flags:  --check   exit 1 if any generated file is stale
 *
 * Schema: knowledge/autonomous-ai/README.md
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DATA = "knowledge/autonomous-ai/page.json";
const PORTFOLIO = "knowledge/portfolio/entries.json";
const OUT_DIR = "sites/autonomous-ai";
const ORIGIN = "https://life.ayushrai.site";
const OG_IMAGE = `${ORIGIN}/assets/images/portraits/ayush-rai--workspace-2024.jpg`;
const STYLESHEET = "/styles/site.css?v=20261208";
const HUB_PATH = "/sites/autonomous-ai";

const DATE_RE = /^(\d{4})(?:-(0[1-9]|1[0-2]))?(?:-(0[1-9]|[12]\d|3[01]))?$/;
const EXTERNAL_RE = /^https?:\/\/\S+$/;
const INTERNAL_RE = /^(\/|#)\S*$/;
const MD_LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)/g;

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

function validate(data, portfolioIds) {
  const v = makeValidator();
  v.walkStrings(data, "data");
  if (!str(data.updated) || !DATE_RE.test(str(data.updated))) v.err("updated", "must be YYYY-MM-DD");
  for (const f of ["intro", "workingOn"]) if (!str(data[f])) v.err(f, "is required");
  const introLoom = parseLoom(data.introLoom);
  if (introLoom && introLoom.error) v.err("introLoom", introLoom.error);
  if (!Array.isArray(data.resources) || !data.resources.length) v.err("resources", "must be a non-empty array");
  (data.resources || []).forEach((r, i) => {
    const where = `resources[${i}]`;
    if (!r || !str(r.title) || !str(r.href)) v.err(where, "needs title and href");
    if (str(r.href)) v.checkHref(`${where}.href`, str(r.href));
    if (!str(r.note)) v.err(where, "note is required");
  });
  (data.related || []).forEach((id, i) => {
    if (!portfolioIds.has(id)) v.err(`related[${i}]`, `id "${id}" does not match a portfolio entry`);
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

function shell({ title, description, urlPath, crumbs, graph, source, body, mdHref, jsonHref }) {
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
  const alternate = [
    mdHref ? `  <link rel="alternate" type="text/markdown" href="${escapeHtml(`${ORIGIN}${mdHref}`)}">` : "",
    jsonHref ? `  <link rel="alternate" type="application/json" href="${escapeHtml(`${ORIGIN}${jsonHref}`)}">` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const alternateBlock = alternate ? `${alternate}\n` : "";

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
${alternateBlock}  <meta property="og:title" content="${t}">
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
  <!-- Generated by scripts/build-autonomous-ai.js from ${source}. Edit the data file and rebuild; do not edit this HTML. -->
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

function hubDescription() {
  return "Notes on Grokbot, Hermes Agent, OpenClaw, and small language models. Current work, not a shipped product.";
}

function renderPage(data, portfolio) {
  const related = (data.related || [])
    .map((id) => (portfolio.entries || []).find((e) => e.id === id))
    .filter(Boolean)
    .map((e) => `<li><a href="/sites/projects-and-learning/${escapeHtml(e.id)}">${escapeHtml(e.title)}</a> <span class="muted">; ${escapeHtml(e.summary)}</span></li>`)
    .join("\n        ");

  const resources = data.resources
    .map(
      (r) => `        <li class="work-item">
          <p class="work-item__title">${anchor(r.href, r.title)}</p>
          <p>${inline(r.note)}</p>
        </li>`
    )
    .join("\n");

  const body = `    <h1>Autonomous AI</h1>
    <p class="tagline">${inline(data.intro)}</p>
    <nav class="reading-toc" aria-label="On this page">
      <a href="#intro-video">Intro</a>
      <a href="#working-on">What I am doing</a>
      <a href="#for-agents">For agents</a>
      <a href="#resources">Tools and resources</a>
      <a href="#related">Related work</a>
    </nav>

    <section aria-labelledby="intro-video">
      <h2 id="intro-video">Intro</h2>
      <p>A short intro to this work when I have recorded one.</p>
${videoHtml(data.introLoom, {
  pending: "I have not published an intro video for this work yet.",
  title: "Autonomous AI intro",
  captionFallback: "Intro to autonomous AI work",
})}
    </section>

    <section aria-labelledby="working-on">
      <h2 id="working-on">What I am doing</h2>
${paragraphs(data.workingOn, "      ")}
${str(data.statusNote) ? paragraphs(data.statusNote, "      ") : ""}
    </section>

    <section aria-labelledby="for-agents">
      <h2 id="for-agents">For agents</h2>
${paragraphs(
  str(data.agentNote) ||
    "These notes are public. Agents may read or scrape them. Prefer the markdown twin, then the JSON.",
  "      "
)}
      <p>Markdown: ${anchor(`${HUB_PATH}/index.md`, `${HUB_PATH}/index.md`)}. JSON: ${anchor(`${HUB_PATH}/index.json`, `${HUB_PATH}/index.json`)}. Site index: ${anchor("/llms.txt", "/llms.txt")}.</p>
    </section>

    <section aria-labelledby="resources">
      <h2 id="resources">Tools and resources</h2>
      <p class="muted">Official sites for the runtimes I am using. Notes are mine; the products are not.</p>
      <ul class="work-list">
${resources}
      </ul>
    </section>
${
  related
    ? `
    <section aria-labelledby="related">
      <h2 id="related">Related work</h2>
      <p class="muted">Shipped or public systems that sit next to this, without repeating their case studies.</p>
      <ul class="related-links">
        ${related}
      </ul>
    </section>`
    : ""
}

    <p class="foot"><a href="/">Home</a> · <a href="/sites/skills">Skills</a> · <a href="/sites/projects-and-learning">Projects &amp; Learning</a> · <a href="/sites/ai">AI</a></p>`;

  return shell({
    title: "Autonomous AI; Ayush Rai",
    description: hubDescription(),
    urlPath: HUB_PATH,
    crumbs: [
      { label: "Home", href: "/" },
      { label: "Autonomous AI", href: HUB_PATH },
    ],
    graph: [
      {
        "@type": "WebPage",
        "@id": `${ORIGIN}${HUB_PATH}#page`,
        url: `${ORIGIN}${HUB_PATH}`,
        name: "Autonomous AI",
        isPartOf: { "@id": `${ORIGIN}/#website` },
        about: { "@id": `${ORIGIN}/#person` },
        dateModified: str(data.updated),
        encoding: [
          { "@type": "MediaObject", encodingFormat: "text/markdown", contentUrl: `${ORIGIN}${HUB_PATH}/index.md` },
          { "@type": "MediaObject", encodingFormat: "application/json", contentUrl: `${ORIGIN}${HUB_PATH}/index.json` },
        ],
      },
    ],
    source: DATA,
    mdHref: `${HUB_PATH}/index.md`,
    jsonHref: `${HUB_PATH}/index.json`,
    body,
  });
}

function renderMarkdown(data, portfolio) {
  const resources = data.resources.map((r) => `- [${r.title}](${r.href}): ${r.note}`).join("\n");
  const related = (data.related || [])
    .map((id) => (portfolio.entries || []).find((e) => e.id === id))
    .filter(Boolean)
    .map((e) => `- [${e.title}](${ORIGIN}/sites/projects-and-learning/${e.id}): ${e.summary}`)
    .join("\n");
  return `# Autonomous AI

${data.intro}

HTML page: ${ORIGIN}${HUB_PATH}
Markdown: ${ORIGIN}${HUB_PATH}/index.md
JSON: ${ORIGIN}${HUB_PATH}/index.json

This markdown twin is for agents. The HTML page is the reading view. Agents may read or scrape these notes.

Intro video: not published yet.

## What I am doing

${data.workingOn}

${str(data.statusNote) ? `${data.statusNote}\n` : ""}
${str(data.agentNote) ? `## For agents\n\n${data.agentNote}\n\n` : ""}## Tools and resources

${resources}

## Related work

${related}
`;
}

function renderPublicJson(data, portfolio) {
  const related = (data.related || [])
    .map((id) => (portfolio.entries || []).find((e) => e.id === id))
    .filter(Boolean)
    .map((e) => ({
      id: e.id,
      title: e.title,
      summary: e.summary,
      href: `${ORIGIN}/sites/projects-and-learning/${e.id}`,
    }));
  return `${JSON.stringify(
    {
      id: data.id,
      title: data.title,
      updated: data.updated,
      html: `${ORIGIN}${HUB_PATH}`,
      markdown: `${ORIGIN}${HUB_PATH}/index.md`,
      json: `${ORIGIN}${HUB_PATH}/index.json`,
      agent_readable: true,
      intro: data.intro,
      workingOn: data.workingOn,
      statusNote: data.statusNote || "",
      agentNote: data.agentNote || "",
      resources: data.resources,
      related,
    },
    null,
    2
  )}\n`;
}

function upsertSeoPages({ check }) {
  const rel = "config/seo-pages.json";
  const configPath = path.join(ROOT, rel);
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const wanted = [
    {
      file: `${OUT_DIR}/index.html`,
      path: HUB_PATH,
      title: "Autonomous AI; Ayush Rai",
      description: hubDescription(),
    },
  ];
  const wantedPaths = new Set(wanted.map((p) => p.path));
  const others = (config.pages || []).filter((p) => !String(p.file || "").startsWith(`${OUT_DIR}/`));
  const nextPages = [...others, ...wanted].sort((a, b) => a.path.localeCompare(b.path));
  const next = { ...config, pages: nextPages };
  const serialized = `${JSON.stringify(next, null, 2)}\n`;
  if (check) {
    const missing = wanted.filter((p) => !(config.pages || []).some((x) => x.path === p.path && x.file === p.file));
    if (missing.length) {
      console.error(`${rel} is missing the autonomous AI page. Run: npm run build:autonomous-ai`);
      return false;
    }
    const extra = (config.pages || []).filter(
      (p) => String(p.file || "").startsWith(`${OUT_DIR}/`) && !wantedPaths.has(p.path)
    );
    if (extra.length) {
      console.error(`${rel} has leftover autonomous AI pages. Run: npm run build:autonomous-ai`);
      return false;
    }
    console.log(`${rel} lists the autonomous AI page.`);
    return true;
  }
  fs.writeFileSync(configPath, serialized, "utf8");
  console.log(`Updated ${rel}`);
  return true;
}

function writeIfChanged(rel, contents, { check }) {
  const outPath = path.join(ROOT, rel);
  if (check) {
    const onDisk = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8") : "";
    if (onDisk !== contents) {
      console.error(`${rel} is out of date. Run: npm run build:autonomous-ai`);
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
  let portfolio;
  try {
    data = JSON.parse(fs.readFileSync(path.join(ROOT, DATA), "utf8"));
    portfolio = JSON.parse(fs.readFileSync(path.join(ROOT, PORTFOLIO), "utf8"));
  } catch (e) {
    console.error(`Cannot read data: ${e.message}`);
    process.exit(1);
  }
  const ids = new Set((portfolio.entries || []).map((e) => e.id));
  const errors = validate(data, ids);
  if (errors.length) {
    console.error(`Invalid ${DATA}:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  let ok = true;
  ok = writeIfChanged(path.join(OUT_DIR, "index.html"), renderPage(data, portfolio), { check }) && ok;
  ok = writeIfChanged(path.join(OUT_DIR, "index.md"), renderMarkdown(data, portfolio), { check }) && ok;
  ok = writeIfChanged(path.join(OUT_DIR, "index.json"), renderPublicJson(data, portfolio), { check }) && ok;
  ok = upsertSeoPages({ check }) && ok;
  if (!ok) process.exit(1);
}

main();
