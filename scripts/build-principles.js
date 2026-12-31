#!/usr/bin/env node
/**
 * Build /principles (sites/principles/index.html, index.md, index.json)
 * from knowledge/principles/principles.json.
 * Flags: --check
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DATA = "knowledge/principles/principles.json";
const OUT_DIR = "sites/principles";
const ORIGIN = "https://life.ayushrai.site";
const STYLESHEET = "/styles/site.css?v=20261209r";
const PRINCIPLES_CSS = "/styles/principles.css?v=20261231a";
const PRINCIPLES_JS = "/scripts/principles.js?v=20261231a";
const CHECK = process.argv.includes("--check");

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusClass(status) {
  if (status === "Practising") return "badge--status-practising";
  if (status === "Strongly believe") return "badge--status-strongly";
  return "";
}

function basisClass(basis) {
  return /hypothesis/i.test(basis) ? "badge--basis-hypothesis" : "";
}

function renderInfluencesInline(influences) {
  if (!Array.isArray(influences) || !influences.length) return "<p>Personal observation.</p>";
  const items = influences
    .map((inf) => {
      const label = inf.url
        ? `<a href="${escapeHtml(inf.url)}"${/^https?:\/\//.test(inf.url) ? ' rel="noopener noreferrer"' : ""}>${escapeHtml(inf.label)}</a>`
        : `<strong>${escapeHtml(inf.label)}</strong>`;
      return `<li>${label}: ${escapeHtml(inf.note)}</li>`;
    })
    .join("");
  return `<ul>${items}</ul>`;
}

function renderPrincipleCard(p, cat) {
  const searchBlob = [
    p.title,
    p.core_statement,
    p.explanation,
    p.why_it_matters,
    p.in_practice,
    p.status,
    p.basis,
    cat.title,
    ...(p.influences || []).map((i) => `${i.label} ${i.note}`),
  ].join(" ");

  const historyText = (p.history || [])
    .map((h) => `${h.date}: ${h.note}`)
    .join(" | ");

  return `
        <article class="principle-card" id="${escapeHtml(p.id)}" data-category="${escapeHtml(p.category)}" data-status="${escapeHtml(p.status)}" data-basis="${escapeHtml(p.basis)}" data-search="${escapeHtml(searchBlob)}">
          <details class="principle-details">
            <summary class="principle-summary">
              <div class="principle-summary__top">
                <h3 class="principle-title">${escapeHtml(p.title)}</h3>
                <div class="principle-badges">
                  <span class="badge ${statusClass(p.status)}">${escapeHtml(p.status)}</span>
                  <span class="badge ${basisClass(p.basis)}">${escapeHtml(p.basis)}</span>
                </div>
              </div>
              <p class="principle-core">${escapeHtml(p.core_statement)}</p>
              <span class="principle-toggle-hint" aria-hidden="true"></span>
            </summary>
            <div class="principle-body">
              <div class="principle-grid">
                <div class="principle-field">
                  <h4>Explanation</h4>
                  <p>${escapeHtml(p.explanation)}</p>
                </div>
                <div class="principle-field">
                  <h4>Why it matters</h4>
                  <p>${escapeHtml(p.why_it_matters)}</p>
                </div>
                <div class="principle-field">
                  <h4>In practice</h4>
                  <p>${escapeHtml(p.in_practice)}</p>
                </div>
                <div class="principle-field">
                  <h4>Influences &amp; source</h4>
                  ${renderInfluencesInline(p.influences)}
                </div>
              </div>
              <div class="principle-footer">
                <span>ID: <code>#${escapeHtml(p.id)}</code> · Created ${escapeHtml(p.created)} · Updated ${escapeHtml(p.updated)}${historyText ? ` · Log: ${escapeHtml(historyText)}` : ""}</span>
                <div class="principle-actions">
                  <button type="button" class="principle-action-btn" data-bookmark-id="${escapeHtml(p.id)}" aria-pressed="false">Save</button>
                  <button type="button" class="principle-action-btn" data-copy-link="${escapeHtml(p.id)}">Copy link</button>
                </div>
              </div>
            </div>
          </details>
        </article>`;
}

function renderHtml(data) {
  const byCategory = new Map();
  for (const c of data.categories) byCategory.set(c.id, []);
  for (const p of data.principles) {
    if (!byCategory.has(p.category)) byCategory.set(p.category, []);
    byCategory.get(p.category).push(p);
  }

  const tocCategories = data.categories
    .map(
      (c) =>
        `<li><a href="#cat-${escapeHtml(c.id)}"><span class="principles-toc__num">${escapeHtml(c.number)}</span><span>${escapeHtml(c.title)}</span></a></li>`
    )
    .join("\n        ");

  const categoryOptions = data.categories
    .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.number)}. ${escapeHtml(c.title)}</option>`)
    .join("\n          ");

  const statusChips = [
    `<button type="button" class="principles-chip" data-status-filter="all" aria-pressed="true">All statuses</button>`,
    ...data.statuses.map(
      (s) =>
        `<button type="button" class="principles-chip" data-status-filter="${escapeHtml(s.id)}" aria-pressed="false">${escapeHtml(s.id)}</button>`
    ),
  ].join("\n          ");

  const statusLegend = data.statuses
    .map(
      (s) =>
        `<span class="status-legend__item"><strong>${escapeHtml(s.id)}:</strong> ${escapeHtml(s.description)}</span>`
    )
    .join("\n      ");

  const categorySections = data.categories
    .map((c) => {
      const items = byCategory.get(c.id) || [];
      const cards = items.map((p) => renderPrincipleCard(p, c)).join("\n");
      return `
    <section class="principle-category" id="cat-${escapeHtml(c.id)}" aria-labelledby="heading-${escapeHtml(c.id)}">
      <header class="principle-category__header">
        <p class="principle-category__kicker">Category ${escapeHtml(c.number)} · ${items.length} principles</p>
        <h2 class="principle-category__title" id="heading-${escapeHtml(c.id)}">${escapeHtml(c.number)}. ${escapeHtml(c.title)}</h2>
        <p class="principle-category__guide">"${escapeHtml(c.guiding_idea)}"</p>
        <p class="principle-category__summary">${escapeHtml(c.summary)}</p>
      </header>
      <div class="principle-list">
${cards}
      </div>
    </section>`;
    })
    .join("\n");

  const worldviewHtml = data.central_philosophy.worldview
    .map((para) => `<p>${escapeHtml(para)}</p>`)
    .join("\n      ");

  const osHtml = data.operating_system
    .map(
      (block) => `
        <article class="os-card" id="${escapeHtml(block.id)}">
          <h3>${escapeHtml(block.title)}</h3>
          <ul>
            ${block.items.map((it) => `<li>${escapeHtml(it)}</li>`).join("\n            ")}
          </ul>
        </article>`
    )
    .join("\n");

  const influencesHtml = data.influences.groups
    .map(
      (g) => `
      <div class="influences-group" id="inf-${escapeHtml(g.id)}">
        <h3>${escapeHtml(g.title)}</h3>
        <ul class="influences-list">
          ${g.entries
            .map((e) => {
              const name = e.url
                ? `<a href="${escapeHtml(e.url)}"${/^https?:\/\//.test(e.url) ? ' rel="noopener noreferrer"' : ""}>${escapeHtml(e.name)}</a>`
                : `<strong>${escapeHtml(e.name)}</strong>`;
              return `<li><span>${name}</span><span>${escapeHtml(e.detail)}</span></li>`;
            })
            .join("\n          ")}
        </ul>
      </div>`
    )
    .join("\n");

  const questionsHtml = data.open_questions
    .map(
      (q) => `
      <li class="question-item" id="${escapeHtml(q.id)}">
        <p class="question-item__q">${escapeHtml(q.question)}</p>
        <p class="question-item__ctx">${escapeHtml(q.context)}</p>
      </li>`
    )
    .join("\n");

  const revisionHtml = data.revision_history
    .map(
      (r) =>
        `<li><span class="revision-date">${escapeHtml(r.date)}</span><span>${escapeHtml(r.summary)}</span></li>`
    )
    .join("\n      ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Principles; Personal Operating Philosophy; Ayush Rai",
    url: `${ORIGIN}/principles`,
    description: data.central_philosophy.statement,
    dateCreated: data.created,
    dateModified: data.updated,
    author: {
      "@type": "Person",
      "@id": `${ORIGIN}/#person`,
      name: "Ayush Rai",
      url: `${ORIGIN}/`,
    },
    mainEntity: {
      "@type": "DefinedTermSet",
      name: "Ayush Rai Personal Operating Principles",
      numberOfItems: data.principles.length,
      hasDefinedTerm: data.principles.map((p) => ({
        "@type": "DefinedTerm",
        "@id": `${ORIGIN}/principles#${p.id}`,
        name: p.title,
        description: p.core_statement,
        inDefinedTermSet: `${ORIGIN}/principles`,
      })),
    },
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Principles; Personal Operating Philosophy; Ayush Rai</title>
  <meta name="description" content="Ayush Rai's living personal philosophy archive: 60 principles across 12 categories, personal operating system, influences, open questions, and honest areas of growth.">
  <link rel="canonical" href="${ORIGIN}/principles">
  <link rel="alternate" type="text/markdown" href="${ORIGIN}/principles/index.md">
  <link rel="alternate" type="application/json" href="${ORIGIN}/principles/index.json">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <meta property="og:title" content="Principles; Personal Operating Philosophy; Ayush Rai">
  <meta property="og:description" content="${escapeHtml(data.central_philosophy.statement)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${ORIGIN}/principles">
  <meta property="og:image" content="${ORIGIN}/assets/images/portraits/ayush-rai--workspace-2024.jpg">
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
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
  <link rel="stylesheet" href="${PRINCIPLES_CSS}">
  <script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
  <div id="principles-progress" class="principles-progress" aria-hidden="true"></div>
  <a class="skip-link" href="#content">Skip to content</a>
  <main id="content" class="page knowledge-page principles-page">
    <nav class="section-label" aria-label="Breadcrumb"><a href="/">Home</a> / Principles</nav>

    <header class="principles-hero">
      <p class="kicker">Living Notebook · ${escapeHtml(data.subtitle)}</p>
      <h1>${escapeHtml(data.title)}</h1>
      <p class="tagline">${escapeHtml(data.central_philosophy.lead)}</p>
      <div class="philosophy-statement">
        <p class="philosophy-statement__label">Central Philosophy</p>
        <p class="philosophy-statement__quote">${escapeHtml(data.central_philosophy.statement)}</p>
      </div>
      <div class="principles-meta-row">
        <span>${data.principles.length} principles across ${data.categories.length} categories</span>
        <span>Version ${escapeHtml(data.version)}</span>
        <span>Last updated ${escapeHtml(data.updated)}</span>
        <span>Source: <a href="/principles/index.json">JSON</a> · <a href="/principles/index.md">Markdown</a></span>
      </div>
    </header>

    <section id="worldview" class="worldview-prose" aria-labelledby="heading-worldview">
      <h2 id="heading-worldview">Worldview</h2>
      ${worldviewHtml}
    </section>

    <nav class="principles-toc" aria-label="Table of contents">
      <p class="principles-toc__title">Contents</p>
      <div class="principles-toc__sections">
        <a href="#worldview">Worldview</a>
        <a href="#principles-index">Principles Index (${data.principles.length})</a>
        <a href="#operating-system">Operating System</a>
        <a href="#influences">Influences &amp; Reading</a>
        <a href="#open-questions">What I Am Questioning</a>
        <a href="#becoming">Who I Am Becoming</a>
        <a href="#revision-history">Revision History</a>
      </div>
      <ol class="principles-toc__categories">
        ${tocCategories}
      </ol>
    </nav>

    <section id="principles-index" aria-labelledby="heading-principles-index">
      <h2 id="heading-principles-index">Principles Index</h2>
      <div class="status-legend" aria-label="Belief status legend">
      ${statusLegend}
      </div>

      <div class="principles-controls" role="region" aria-label="Search and filter principles">
        <div class="principles-controls__row">
          <div class="principles-search-wrap">
            <label class="skip-link" for="principles-search">Search principles</label>
            <input id="principles-search" class="principles-search" type="search" placeholder="Search principles, reasoning, practice, or influences..." autocomplete="off">
            <span class="principles-search-kbd" aria-hidden="true">/</span>
          </div>
          <label class="skip-link" for="principles-category">Filter by category</label>
          <select id="principles-category" class="principles-select">
            <option value="all">All 12 categories</option>
          ${categoryOptions}
          </select>
          <label class="skip-link" for="principles-basis">Filter by evidence basis</label>
          <select id="principles-basis" class="principles-select">
            <option value="all">All bases</option>
            <option value="Documented in LifeOS">Documented in LifeOS</option>
            <option value="Pattern in work &amp; writing">Pattern in work &amp; writing</option>
            <option value="Aspiration / Hypothesis for review">Aspiration / Hypothesis for review</option>
          </select>
        </div>
        <div class="principles-controls__row">
          <div class="principles-chips" role="group" aria-label="Filter by belief status">
          ${statusChips}
            <button type="button" id="principles-saved-toggle" class="principles-chip" aria-pressed="false">Saved (0)</button>
          </div>
          <div class="principles-toolbar-actions">
            <button type="button" id="principles-expand-all" class="principles-btn">Expand all</button>
            <button type="button" id="principles-collapse-all" class="principles-btn">Collapse all</button>
            <button type="button" id="principles-reset" class="principles-btn">Reset</button>
          </div>
        </div>
        <div class="principles-controls__row">
          <span id="principles-count" class="principles-count" aria-live="polite">Showing ${data.principles.length} of ${data.principles.length} principles</span>
        </div>
      </div>

      <div id="principles-empty" class="empty-state" hidden>
        No principles match your current search or filters. Try clearing a filter or pressing Reset.
      </div>
${categorySections}
    </section>

    <section class="editorial-section" id="operating-system" aria-labelledby="heading-os">
      <h2 id="heading-os">My Personal Operating System</h2>
      <p class="muted">How these principles translate into day-to-day habits across thinking, learning, work, creation, people, decisions, and living.</p>
      <div class="os-grid">
${osHtml}
      </div>
    </section>

    <section class="editorial-section" id="influences" aria-labelledby="heading-influences">
      <h2 id="heading-influences">Books, Thinkers &amp; Cultural Influences</h2>
      <p class="muted">${escapeHtml(data.influences.note)}</p>
${influencesHtml}
    </section>

    <section class="editorial-section" id="open-questions" aria-labelledby="heading-questions">
      <h2 id="heading-questions">What I Am Questioning</h2>
      <p class="muted">Active tensions and unresolved questions where I am still gathering evidence.</p>
      <ul class="questions-list">
${questionsHtml}
      </ul>
    </section>

    <section class="editorial-section" id="becoming" aria-labelledby="heading-becoming">
      <h2 id="heading-becoming">The Person I Am vs. The Person I Want to Become</h2>
      <p class="muted">${escapeHtml(data.becoming.intro)}</p>
      <div class="becoming-grid">
        <article class="becoming-col">
          <h3>Who I am becoming</h3>
          <ul>
            ${data.becoming.who_i_am_becoming.map((x) => `<li>${escapeHtml(x)}</li>`).join("\n            ")}
          </ul>
        </article>
        <article class="becoming-col">
          <h3>What I am still working on</h3>
          <ul>
            ${data.becoming.still_working_on.map((x) => `<li>${escapeHtml(x)}</li>`).join("\n            ")}
          </ul>
        </article>
        <article class="becoming-col">
          <h3>Who I aspire to become</h3>
          <ul>
            ${data.becoming.aspire_to_become.map((x) => `<li>${escapeHtml(x)}</li>`).join("\n            ")}
          </ul>
        </article>
      </div>
    </section>

    <section class="editorial-section" id="revision-history" aria-labelledby="heading-revisions">
      <h2 id="heading-revisions">Revision History &amp; Evolution</h2>
      <p class="muted">This page is generated from <code>knowledge/principles/principles.json</code>. Outdated beliefs are archived rather than silently erased so changes in thinking remain inspectable.</p>
      <ul class="revision-list">
      ${revisionHtml}
      </ul>
    </section>

    <p class="foot"><a href="/">Home</a> · <a href="/about">About</a> · <a href="/about/story">Story</a> · <a href="/sites/books">Books</a> · <a href="/sites/influences">Influences</a> · <a href="/sites/contact">Contact</a></p>
  </main>
  <script src="/scripts/site-chrome.js" defer></script>
  <script src="${PRINCIPLES_JS}" defer></script>
</body>
</html>
`;
}

function renderMarkdown(data) {
  const byCategory = new Map();
  for (const c of data.categories) byCategory.set(c.id, []);
  for (const p of data.principles) byCategory.get(p.category).push(p);

  const lines = [
    `# ${data.title}: ${data.subtitle}`,
    "",
    `> ${data.central_philosophy.statement}`,
    "",
    data.central_philosophy.lead,
    "",
    `HTML page: ${ORIGIN}/principles`,
    `Structured JSON: ${ORIGIN}/principles/index.json`,
    `Last updated: ${data.updated} (v${data.version})`,
    "",
    "## Worldview",
    "",
    ...data.central_philosophy.worldview.flatMap((p) => [p, ""]),
  ];

  for (const c of data.categories) {
    lines.push(`## ${c.number}. ${c.title}`, "", `> ${c.guiding_idea}`, "", c.summary, "");
    for (const p of byCategory.get(c.id) || []) {
      lines.push(
        `### ${p.title} (#${p.id})`,
        "",
        `- **Status:** ${p.status}`,
        `- **Basis:** ${p.basis}`,
        `- **Core statement:** ${p.core_statement}`,
        `- **Explanation:** ${p.explanation}`,
        `- **Why it matters:** ${p.why_it_matters}`,
        `- **In practice:** ${p.in_practice}`,
        `- **Influences:** ${(p.influences || []).map((i) => (i.url ? `[${i.label}](${i.url}): ${i.note}` : `${i.label}: ${i.note}`)).join("; ")}`,
        `- **Updated:** ${p.updated}`,
        ""
      );
    }
  }

  lines.push("## My Personal Operating System", "");
  for (const b of data.operating_system) {
    lines.push(`### ${b.title}`, "", ...b.items.map((it) => `- ${it}`), "");
  }

  lines.push("## Books, Thinkers & Cultural Influences", "", data.influences.note, "");
  for (const g of data.influences.groups) {
    lines.push(`### ${g.title}`, "");
    for (const e of g.entries) {
      lines.push(`- **${e.url ? `[${e.name}](${e.url})` : e.name}:** ${e.detail}`);
    }
    lines.push("");
  }

  lines.push("## What I Am Questioning", "");
  for (const q of data.open_questions) {
    lines.push(`- **${q.question}** ${q.context}`);
  }
  lines.push("");

  lines.push("## Who I Am Becoming", "", data.becoming.intro, "");
  lines.push("### Who I am becoming", "", ...data.becoming.who_i_am_becoming.map((x) => `- ${x}`), "");
  lines.push("### What I am still working on", "", ...data.becoming.still_working_on.map((x) => `- ${x}`), "");
  lines.push("### Who I aspire to become", "", ...data.becoming.aspire_to_become.map((x) => `- ${x}`), "");

  lines.push("## Revision History", "");
  for (const r of data.revision_history) {
    lines.push(`- **${r.date}:** ${r.summary}`);
  }
  lines.push("");

  return lines.join("\n");
}

function main() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, DATA), "utf8"));
  const html = renderHtml(data);
  const md = renderMarkdown(data);
  const json = JSON.stringify(data, null, 2) + "\n";

  const htmlPath = path.join(ROOT, OUT_DIR, "index.html");
  const mdPath = path.join(ROOT, OUT_DIR, "index.md");
  const jsonPath = path.join(ROOT, OUT_DIR, "index.json");

  if (CHECK) {
    const ok =
      fs.existsSync(htmlPath) &&
      fs.existsSync(mdPath) &&
      fs.existsSync(jsonPath) &&
      fs.readFileSync(htmlPath, "utf8") === html &&
      fs.readFileSync(mdPath, "utf8") === md &&
      fs.readFileSync(jsonPath, "utf8") === json;
    if (!ok) {
      console.error("principles page stale. Run: node scripts/build-principles.js");
      process.exit(1);
    }
    console.log(`principles archive up to date (${data.principles.length} principles, ${data.categories.length} categories)`);
    return;
  }

  fs.mkdirSync(path.join(ROOT, OUT_DIR), { recursive: true });
  fs.writeFileSync(htmlPath, html);
  fs.writeFileSync(mdPath, md);
  fs.writeFileSync(jsonPath, json);
  console.log(`Wrote ${OUT_DIR}/index.html, index.md, and index.json (${data.principles.length} principles)`);
}

main();
