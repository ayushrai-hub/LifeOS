#!/usr/bin/env node
/**
 * Build /experience (sites/experience/index.html, index.md, index.json)
 * from knowledge/career/experience/experience.json.
 * Flags: --check
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DATA = "knowledge/career/experience/experience.json";
const OUT_DIR = "sites/experience";
const ORIGIN = "https://life.ayushrai.site";
const STYLESHEET = "/styles/site.css?v=20261209r";
const EXPERIENCE_CSS = "/styles/experience.css?v=20261231a";
const CHECK = process.argv.includes("--check");

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHtml(data) {
  const summaryCards = data.summary_stats
    .map((item) => {
      const val = item.href
        ? `<a href="${escapeHtml(item.href)}">${escapeHtml(item.value)}</a>`
        : escapeHtml(item.value);
      return `
        <div class="exp-summary-card">
          <p class="exp-summary-card__label">${escapeHtml(item.label)}</p>
          <p class="exp-summary-card__value">${val}</p>
        </div>`;
    })
    .join("");

  const filterChips = [
    `<button type="button" class="exp-chip" data-track-filter="all" aria-pressed="true">All (${data.experiences.length})</button>`,
    ...data.tracks.map((t) => {
      const count = data.experiences.filter((e) => e.track === t.id).length;
      return `<button type="button" class="exp-chip" data-track-filter="${escapeHtml(t.id)}" aria-pressed="false">${escapeHtml(t.label)} (${count})</button>`;
    }),
  ].join("\n      ");

  const entriesHtml = data.experiences
    .map((exp) => {
      const resp = (exp.responsibilities || [])
        .map((r) => `<li>${escapeHtml(r)}</li>`)
        .join("\n          ");
      const impact = (exp.impact || [])
        .map((im) => `<li>${escapeHtml(im)}</li>`)
        .join("\n          ");
      const skills = (exp.skills || [])
        .map((sk) => `<span class="exp-skill">${escapeHtml(sk)}</span>`)
        .join("");
      const links = (exp.links || [])
        .map((lk) => `<a href="${escapeHtml(lk.href)}">${escapeHtml(lk.label)}</a>`)
        .join("");

      return `
      <article class="exp-entry" id="${escapeHtml(exp.id)}" data-track="${escapeHtml(exp.track)}">
        <header class="exp-entry__header">
          <div>
            <h2 class="exp-entry__role">${escapeHtml(exp.role)}</h2>
            <p class="exp-entry__org">${escapeHtml(exp.organization)}</p>
          </div>
          <div class="exp-entry__meta">
            <span class="exp-badge exp-badge--strong">${escapeHtml(exp.period)}</span>
            <span class="exp-badge">${escapeHtml(exp.employment_type)}</span>
            <span class="exp-badge">${escapeHtml(exp.location)}</span>
          </div>
        </header>

        <p class="exp-entry__summary">${escapeHtml(exp.summary)}</p>

        <h3 class="exp-entry__subheading">What I did</h3>
        <ul class="exp-entry__list">
          ${resp}
        </ul>

        <h3 class="exp-entry__subheading">Outcomes &amp; evidence</h3>
        <ul class="exp-entry__list">
          ${impact}
        </ul>

        <div class="exp-skills" aria-label="Skills and tools">${skills}</div>

        <footer class="exp-entry__footer">
          <span>Entity: <code>${escapeHtml(exp.entity_id)}</code> · ${escapeHtml(exp.notes)}</span>
          <div class="exp-entry__links">
            ${links}
            <a href="#${escapeHtml(exp.id)}">#link</a>
          </div>
        </footer>
      </article>`;
    })
    .join("\n");

  const eduHtml = (data.education_context || [])
    .map(
      (ed) => `
      <li>
        <div class="exp-edu-top">
          <p class="exp-edu-title">${escapeHtml(ed.institution)}</p>
          <span class="exp-edu-period">${escapeHtml(ed.period)}</span>
        </div>
        <p class="exp-edu-cred">${escapeHtml(ed.credential)}</p>
        <p class="exp-edu-detail">${escapeHtml(ed.detail)}</p>
      </li>`
    )
    .join("\n");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: "Experience; Complete Work & Engineering Record; Ayush Rai",
    url: `${ORIGIN}/experience`,
    description: data.intro,
    dateModified: data.updated,
    mainEntity: {
      "@type": "Person",
      "@id": `${ORIGIN}/#person`,
      name: "Ayush Rai",
      url: `${ORIGIN}/`,
      hasOccupation: data.experiences.map((e) => ({
        "@type": "Role",
        roleName: e.role,
        startDate: e.start,
        ...(e.end ? { endDate: e.end } : {}),
        description: e.summary,
      })),
    },
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Experience; Complete Work Record; Ayush Rai</title>
  <meta name="description" content="Complete, evidence-based record of Ayush Rai's work experiences: Independent AI Engineer, Outlier, FoCDoT Technologies, RLHF/model evaluation programs, Topmate mentoring, All India Radio, RaSoR, UiPath, and Kanha House.">
  <link rel="canonical" href="${ORIGIN}/experience">
  <link rel="alternate" type="text/markdown" href="${ORIGIN}/experience/index.md">
  <link rel="alternate" type="application/json" href="${ORIGIN}/experience/index.json">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <meta property="og:title" content="Experience; Complete Work Record; Ayush Rai">
  <meta property="og:description" content="Every documented engineering, AI evaluation, mentoring, media, and campus role for Ayush Rai.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${ORIGIN}/experience">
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
  <link rel="stylesheet" href="${EXPERIENCE_CSS}">
  <script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
  <a class="skip-link" href="#content">Skip to content</a>
  <main id="content" class="page knowledge-page experience-page">
    <nav class="section-label" aria-label="Breadcrumb"><a href="/">Home</a> / Experience</nav>

    <header class="experience-hero">
      <p class="kicker">Career Record · ${escapeHtml(data.subtitle)}</p>
      <h1>${escapeHtml(data.title)}</h1>
      <p class="tagline">${escapeHtml(data.intro)}</p>
      <div class="exp-summary-grid">
        ${summaryCards}
      </div>
    </header>

    <div class="exp-filters" role="group" aria-label="Filter experience by track">
      ${filterChips}
      <span id="exp-count" class="exp-count" aria-live="polite">Showing ${data.experiences.length} of ${data.experiences.length} entries</span>
    </div>

    <section class="exp-timeline" aria-label="Chronological work experience">
${entriesHtml}
    </section>

    <section class="exp-section" id="education-context" aria-labelledby="heading-edu">
      <h2 id="heading-edu">Education &amp; Policy Context</h2>
      <p class="muted">Academic and policy foundations alongside the work timeline above.</p>
      <ul class="exp-edu-list">
${eduHtml}
      </ul>
    </section>

    <p class="foot"><a href="/">Home</a> · <a href="/resume">Resume (HTML + PDF)</a> · <a href="/sites/work">Proof of Work</a> · <a href="/principles">Principles</a> · <a href="/sites/contact">Contact</a> · <a href="/experience/index.json">JSON</a> · <a href="/experience/index.md">Markdown</a></p>
  </main>
  <script src="/scripts/site-chrome.js" defer></script>
  <script>
    (function () {
      var chips = document.querySelectorAll("[data-track-filter]");
      var entries = document.querySelectorAll(".exp-entry");
      var countEl = document.getElementById("exp-count");
      for (var i = 0; i < chips.length; i++) {
        chips[i].addEventListener("click", function (e) {
          var chosen = e.currentTarget.getAttribute("data-track-filter");
          var shown = 0;
          for (var j = 0; j < chips.length; j++) {
            chips[j].setAttribute("aria-pressed", chips[j].getAttribute("data-track-filter") === chosen ? "true" : "false");
          }
          for (var k = 0; k < entries.length; k++) {
            var match = chosen === "all" || entries[k].getAttribute("data-track") === chosen;
            entries[k].hidden = !match;
            if (match) shown++;
          }
          if (countEl) countEl.textContent = "Showing " + shown + " of " + entries.length + " entries";
        });
      }
    })();
  </script>
</body>
</html>
`;
}

function renderMarkdown(data) {
  const lines = [
    `# ${data.title}: ${data.subtitle}`,
    "",
    data.intro,
    "",
    `HTML page: ${ORIGIN}/experience`,
    `Structured JSON: ${ORIGIN}/experience/index.json`,
    `Canonical resume: ${ORIGIN}/resume`,
    `Last updated: ${data.updated}`,
    "",
  ];

  for (const exp of data.experiences) {
    lines.push(
      `## ${exp.role} @ ${exp.organization} (${exp.period})`,
      "",
      `- **Type:** ${exp.employment_type}`,
      `- **Location:** ${exp.location}`,
      `- **Entity:** \`${exp.entity_id}\``,
      "",
      exp.summary,
      "",
      "### What I did",
      "",
      ...(exp.responsibilities || []).map((r) => `- ${r}`),
      "",
      "### Outcomes & evidence",
      "",
      ...(exp.impact || []).map((im) => `- ${im}`),
      "",
      `- **Skills:** ${(exp.skills || []).join(", ")}`,
      `- **Notes:** ${exp.notes}`,
      ""
    );
  }

  lines.push("## Education & Policy Context", "");
  for (const ed of data.education_context || []) {
    lines.push(`- **${ed.institution}** (${ed.period}): ${ed.credential}. ${ed.detail}`);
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
      console.error("experience page stale. Run: node scripts/build-experience.js");
      process.exit(1);
    }
    console.log(`experience archive up to date (${data.experiences.length} entries)`);
    return;
  }

  fs.mkdirSync(path.join(ROOT, OUT_DIR), { recursive: true });
  fs.writeFileSync(htmlPath, html);
  fs.writeFileSync(mdPath, md);
  fs.writeFileSync(jsonPath, json);
  console.log(`Wrote ${OUT_DIR}/index.html, index.md, and index.json (${data.experiences.length} entries)`);
}

main();
