#!/usr/bin/env node
/**
 * Build /other directory from knowledge/other/directory.json
 * Flags: --check
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DATA = "knowledge/other/directory.json";
const OUT_DIR = "sites/other";
const ORIGIN = "https://life.ayushrai.site";
const STYLESHEET = "/styles/site.css?v=20261209r";
const CHECK = process.argv.includes("--check");

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function verifyHref(href) {
  const u = href.replace(/\/$/, "") || "/";
  let rel;
  if (u.startsWith("/sites/")) rel = path.join("sites", u.slice("/sites/".length), "index.html");
  else if (u.startsWith("/about")) rel = path.join("sites", u.slice(1), "index.html");
  else if (u === "/developers") rel = "sites/developers/index.html";
  else if (u === "/privacy") rel = "sites/privacy/index.html";
  else if (["/mcp", "/sdk", "/cli"].includes(u)) rel = path.join("sites", u.slice(1), "index.html");
  else if (u === "/articles") rel = "sites/articles/index.html";
  else if (u === "/resume") rel = "sites/resume/index.html";
  else if (u === "/links") rel = "sites/links/index.html";
  else if (u === "/other") rel = "sites/other/index.html";
  else rel = path.join("sites", u.slice(1), "index.html");
  return fs.existsSync(path.join(ROOT, rel));
}

function renderHtml(data) {
  const toc = data.categories
    .map((c) => `<a href="#${escapeHtml(c.id)}">${escapeHtml(c.label)}</a>`)
    .join("\n      ");
  const sections = data.categories
    .map((c) => {
      const rows = c.entries
        .map(
          (e) => `          <tr>
            <th scope="row"><a href="${escapeHtml(e.href)}">${escapeHtml(e.title)}</a></th>
            <td><a href="${escapeHtml(e.href)}"><code>${escapeHtml(e.href)}</code></a></td>
            <td>${escapeHtml(e.description)}</td>
          </tr>`
        )
        .join("\n");
      return `
    <section aria-labelledby="${escapeHtml(c.id)}">
      <h2 id="${escapeHtml(c.id)}">${escapeHtml(c.label)}</h2>
      <div class="reading-table-wrap links-table-wrap" tabindex="0">
        <table class="reading-table skills-table links-table">
          <thead>
            <tr>
              <th scope="col">Page</th>
              <th scope="col">Path</th>
              <th scope="col">What you will find</th>
            </tr>
          </thead>
          <tbody>
${rows}
          </tbody>
        </table>
      </div>
    </section>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Other; directory of secondary pages; Ayush Rai</title>
  <meta name="description" content="Directory of secondary pages on life.ayushrai.site: engineering indexes, learning, writing, career, life sections, and agent resources.">
  <link rel="canonical" href="${ORIGIN}/other">
  <link rel="alternate" type="text/markdown" href="${ORIGIN}/other/index.md">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <meta property="og:title" content="Other; directory of secondary pages; Ayush Rai">
  <meta property="og:description" content="Full directory of secondary pages kept off the minimal homepage.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${ORIGIN}/other">
  <meta property="og:image" content="${ORIGIN}/assets/images/portraits/ayush-rai--workspace-2024.jpg">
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
  <script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
  <a class="skip-link" href="#content">Skip to content</a>
  <main id="content" class="page knowledge-page page-wide">
    <nav class="section-label" aria-label="Breadcrumb"><a href="/">Home</a> / Other</nav>
    <p class="kicker">Directory</p>
    <h1>Other</h1>
    <p class="tagline">${escapeHtml(data.intro)}</p>
    <nav class="reading-toc" aria-label="On this page">
      ${toc}
    </nav>
${sections}
    <p class="foot"><a href="/">Home</a> · <a href="/links">Links</a> · <a href="/sites/search">Search</a></p>
  </main>
  <script src="/scripts/site-chrome.js" defer></script>
</body>
</html>
`;
}

function renderMarkdown(data) {
  const blocks = data.categories
    .map((c) => {
      const rows = c.entries
        .map((e) => `| [${e.title}](${ORIGIN}${e.href}) | \`${e.href}\` | ${e.description.replace(/\|/g, "/")} |`)
        .join("\n");
      return `## ${c.label}\n\n| Page | Path | What you will find |\n| --- | --- | --- |\n${rows}`;
    })
    .join("\n\n");
  return `# Other

${data.intro}

HTML page: ${ORIGIN}/other

${blocks}
`;
}

function main() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, DATA), "utf8"));
  const missing = [];
  for (const c of data.categories) {
    for (const e of c.entries) {
      if (!verifyHref(e.href)) missing.push(e.href);
    }
  }
  if (missing.length) {
    console.error("Missing pages:", missing.join(", "));
    process.exit(1);
  }
  const html = renderHtml(data);
  const md = renderMarkdown(data);
  const htmlPath = path.join(ROOT, OUT_DIR, "index.html");
  const mdPath = path.join(ROOT, OUT_DIR, "index.md");
  if (CHECK) {
    const ok =
      fs.existsSync(htmlPath) &&
      fs.existsSync(mdPath) &&
      fs.readFileSync(htmlPath, "utf8") === html &&
      fs.readFileSync(mdPath, "utf8") === md;
    if (!ok) {
      console.error("other page stale. Run: node scripts/build-other.js");
      process.exit(1);
    }
    console.log(`other directory up to date (${data.categories.reduce((n, c) => n + c.entries.length, 0)} entries)`);
    return;
  }
  fs.mkdirSync(path.join(ROOT, OUT_DIR), { recursive: true });
  fs.writeFileSync(htmlPath, html);
  fs.writeFileSync(mdPath, md);
  console.log(`Wrote ${OUT_DIR}/index.html and index.md`);
}

main();
