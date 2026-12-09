#!/usr/bin/env node
/**
 * Build the Skills page.
 *
 * Reads:  knowledge/skills/catalog.json
 * Writes: sites/skills/index.html
 *         sites/skills/index.md
 *         sites/skills/index.json
 *
 * Flags:  --check   exit 1 if any generated file is stale
 *
 * Schema: knowledge/skills/README.md
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DATA = "knowledge/skills/catalog.json";
const OUT_DIR = "sites/skills";
const ORIGIN = "https://life.ayushrai.site";
const OG_IMAGE = `${ORIGIN}/assets/images/portraits/ayush-rai--workspace-2024.jpg`;
const STYLESHEET = "/styles/site.css?v=20261209pub";
const HUB_PATH = "/sites/skills";

const DATE_RE = /^(\d{4})(?:-(0[1-9]|1[0-2]))?(?:-(0[1-9]|[12]\d|3[01]))?$/;
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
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
  if (!Array.isArray(data.domains) || !data.domains.length) v.err("domains", "must be a non-empty array");
  const ids = new Set();
  (data.domains || []).forEach((d, i) => {
    const where = `domains[${i}]${d && d.id ? ` (${d.id})` : ""}`;
    if (!d || typeof d !== "object") return v.err(where, "must be an object");
    if (!ID_RE.test(str(d.id))) v.err(where, "id must be kebab-case");
    else if (ids.has(d.id)) v.err(where, "duplicate id");
    ids.add(d.id);
    if (!str(d.label)) v.err(where, "label is required");
    if (!Array.isArray(d.rows) || !d.rows.length) v.err(where, "rows must be a non-empty array");
    (d.rows || []).forEach((r, j) => {
      const rw = `${where}.rows[${j}]`;
      if (!r || typeof r !== "object") return v.err(rw, "must be an object");
      if (!str(r.skill)) v.err(rw, "skill is required");
      if (!str(r.application)) v.err(rw, "application is required");
      if (str(r.docs)) v.checkHref(`${rw}.docs`, str(r.docs));
      v.checkLinks(`${rw}.links`, r.links);
    });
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
  <!-- Generated by scripts/build-skills.js from ${source}. Edit the data file and rebuild; do not edit this HTML. -->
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
  return "Skills of Ayush Rai grouped by domain, each row tied to a public project or page. No proficiency scores.";
}

function extraLinks(row) {
  if (!Array.isArray(row.links) || !row.links.length) return "";
  return ` ${row.links.map((l) => anchor(l.href, l.label)).join(", ")}`;
}

function skillCell(row) {
  const label = escapeHtml(row.skill);
  const docs = str(row.docs);
  if (!docs) return label;
  return `<a href="${escapeHtml(docs)}"${relFor(docs)}>${label}</a>`;
}

function renderTable(domain) {
  const rows = domain.rows
    .map(
      (r) => `          <tr>
            <th scope="row">${skillCell(r)}</th>
            <td>${escapeHtml(domain.label)}</td>
            <td>${inline(r.application)}${extraLinks(r)}</td>
          </tr>`
    )
    .join("\n");
  return `
    <section aria-labelledby="${escapeHtml(domain.id)}">
      <h2 id="${escapeHtml(domain.id)}">${escapeHtml(domain.label)}</h2>
      <div class="reading-table-wrap skills-table-wrap skills-directory" tabindex="0">
        <table class="reading-table skills-table">
          <thead>
            <tr>
              <th scope="col">Skill or technology</th>
              <th scope="col">Domain</th>
              <th scope="col">Where it shows up</th>
            </tr>
          </thead>
          <tbody>
${rows}
          </tbody>
        </table>
      </div>
    </section>`;
}

function renderRelationshipMap(data) {
  const rel = Array.isArray(data.relationships) ? data.relationships : [];
  if (!rel.length) return "";
  const names = [];
  const seen = new Set();
  for (const r of rel) {
    for (const n of [r.from, r.to]) {
      if (!seen.has(n)) {
        seen.add(n);
        names.push(n);
      }
    }
  }
  const cols = 4;
  const cellW = 180;
  const cellH = 72;
  const width = cols * cellW + 40;
  const rowsN = Math.ceil(names.length / cols);
  const height = rowsN * cellH + 40;
  const pos = new Map();
  names.forEach((n, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    pos.set(n, { x: 20 + c * cellW + cellW / 2, y: 28 + r * cellH + 18 });
  });
  const edges = rel
    .map((r) => {
      const a = pos.get(r.from);
      const b = pos.get(r.to);
      if (!a || !b) return "";
      return `<line class="edge" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"><title>${escapeHtml(r.from)} → ${escapeHtml(r.to)}: ${escapeHtml(r.why || "")}</title></line>`;
    })
    .join("\n");
  const nodes = names
    .map((n) => {
      const p = pos.get(n);
      const label = n.length > 22 ? `${n.slice(0, 20)}…` : n;
      return `<g><rect class="node" x="${p.x - 70}" y="${p.y - 14}" width="140" height="28" rx="2"/><text text-anchor="middle" x="${p.x}" y="${p.y + 4}">${escapeHtml(label)}</text><title>${escapeHtml(n)}</title></g>`;
    })
    .join("\n");
  const list = rel
    .map((r) => `<li><strong>${escapeHtml(r.from)}</strong> → <strong>${escapeHtml(r.to)}</strong>: ${escapeHtml(r.why || "")}</li>`)
    .join("\n");
  return `
    <section aria-labelledby="relationships">
      <h2 id="relationships">How these skills connect</h2>
      <p>Edges are verified against public work on this site. Hover a line for the reason. The list under the diagram is the accessible version of the same map.</p>
      <div class="skills-map" role="img" aria-label="Skill relationship map">
        <svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
${edges}
${nodes}
        </svg>
      </div>
      <ul class="related-links">
${list}
      </ul>
    </section>`;
}

function renderHub(data) {
  const toc = [
    `<a href="#relationships">Relationships</a>`,
    ...data.domains.map((d) => `<a href="#${escapeHtml(d.id)}">${escapeHtml(d.label)}</a>`),
  ].join("\n      ");
  const body = `    <p class="kicker">Capability map</p>
    <h1>Skills</h1>
    <p class="tagline">An interconnected engineering system, not a keyword list.</p>
${paragraphs(data.intro, "    ")}
    <p class="muted">Domain is the section heading. There are no years or star ratings. If a tool only appears as an icon on GitHub, it is not listed here. Prefer ${anchor(`${HUB_PATH}/index.md`, "markdown")} or ${anchor(`${HUB_PATH}/index.json`, "JSON")} for agents.</p>
    <nav class="reading-toc" aria-label="On this page">
      ${toc}
    </nav>
${renderRelationshipMap(data)}
${data.domains.map(renderTable).join("\n")}

    <aside class="related-panel">
      <h2>Continue</h2>
      <ul class="related-links">
        <li><a href="/sites/projects-and-learning">Projects that prove these skills</a></li>
        <li><a href="/articles">Articles</a></li>
        <li><a href="/sites/autonomous-ai">Autonomous AI notes</a></li>
      </ul>
    </aside>
    <p class="foot"><a href="/">Home</a> · <a href="/sites/projects-and-learning">Projects &amp; Learning</a> · <a href="/sites/work">Work</a></p>`;

  return shell({
    title: "Skills; Ayush Rai",
    description: hubDescription(),
    urlPath: HUB_PATH,
    crumbs: [
      { label: "Home", href: "/" },
      { label: "Skills", href: HUB_PATH },
    ],
    graph: [
      {
        "@type": "CollectionPage",
        "@id": `${ORIGIN}${HUB_PATH}#page`,
        url: `${ORIGIN}${HUB_PATH}`,
        name: "Skills",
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

function renderHubMarkdown(data) {
  const blocks = data.domains
    .map((d) => {
      const rows = d.rows
        .map((r) => {
          const name = str(r.docs) ? `[${r.skill}](${r.docs})` : `**${r.skill}**`;
          return `- ${name}: ${r.application}`;
        })
        .join("\n");
      return `## ${d.label}\n\n${rows}`;
    })
    .join("\n\n");
  const rel = (data.relationships || [])
    .map((r) => `- ${r.from} → ${r.to}: ${r.why || ""}`)
    .join("\n");
  return `# Skills

${data.intro}

HTML page: ${ORIGIN}${HUB_PATH}
Markdown: ${ORIGIN}${HUB_PATH}/index.md
JSON: ${ORIGIN}${HUB_PATH}/index.json

This markdown twin is for agents. The HTML page is the reading view. Agents may read or scrape this list.

## How these skills connect

${rel}

${blocks}

Rows only appear when a public page can back them. Skill names link to official docs when a verified URL exists.
`;
}

function renderPublicJson(data) {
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
      relationships: data.relationships || [],
      domains: data.domains.map((d) => ({
        id: d.id,
        label: d.label,
        rows: d.rows.map((r) => ({
          skill: r.skill,
          docs: r.docs || null,
          application: r.application,
        })),
      })),
    },
    null,
    2
  )}\n`;
}

function upsertSeoPages(data, { check }) {
  const rel = "config/seo-pages.json";
  const configPath = path.join(ROOT, rel);
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const wanted = [
    {
      file: `${OUT_DIR}/index.html`,
      path: HUB_PATH,
      title: "Skills; Ayush Rai",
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
      console.error(`${rel} is missing the skills page. Run: npm run build:skills`);
      return false;
    }
    const extra = (config.pages || []).filter(
      (p) => String(p.file || "").startsWith(`${OUT_DIR}/`) && !wantedPaths.has(p.path)
    );
    if (extra.length) {
      console.error(`${rel} has leftover skills pages. Run: npm run build:skills`);
      return false;
    }
    console.log(`${rel} lists the skills page.`);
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
      console.error(`${rel} is out of date. Run: npm run build:skills`);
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
  ok = writeIfChanged(path.join(OUT_DIR, "index.json"), renderPublicJson(data), { check, planned }) && ok;
  ok = upsertSeoPages(data, { check }) && ok;
  if (!ok) process.exit(1);
}

main();
