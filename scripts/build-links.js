#!/usr/bin/env node
/**
 * Build /links from knowledge/links/directory.json (external + site URLs).
 * Keeps content out of the repository root.
 * Flags: --check
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DATA = "knowledge/links/directory.json";
const OUT_DIR = "sites/links";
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

function renderHtml(data) {
  const toc = data.categories
    .map((c) => `<a href="#${escapeHtml(c.id)}">${escapeHtml(c.label)}</a>`)
    .join("\n      ");
  const sections = data.categories
    .map((c) => {
      const items = c.entries
        .map(
          (e) => `      <li class="other-item">
        <p class="other-item__title"><a href="${escapeHtml(e.href)}"${/^https?:\/\//.test(e.href) ? ' rel="noopener noreferrer"' : ""}>${escapeHtml(e.title)}</a></p>
        <p>${escapeHtml(e.description)}</p>
      </li>`
        )
        .join("\n");
      return `
    <section aria-labelledby="${escapeHtml(c.id)}">
      <h2 id="${escapeHtml(c.id)}">${escapeHtml(c.label)}</h2>
      <ul class="other-list">
${items}
      </ul>
    </section>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Links; public websites and profiles; Ayush Rai</title>
  <meta name="description" content="Curated public websites, booking, GitHub, products, and profiles for Ayush Rai, with status notes.">
  <link rel="canonical" href="${ORIGIN}/links">
  <link rel="alternate" type="text/markdown" href="${ORIGIN}/links/index.md">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <meta property="og:title" content="Links; public websites and profiles; Ayush Rai">
  <meta property="og:description" content="Curated public websites, booking, GitHub, products, and profiles.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${ORIGIN}/links">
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
  <main id="content" class="page knowledge-page">
    <nav class="section-label" aria-label="Breadcrumb"><a href="/">Home</a> / Links</nav>
    <p class="kicker">Directory</p>
    <h1>Links</h1>
    <p class="tagline">${escapeHtml(data.intro)}</p>
    <p class="muted">Unchecked freelance marketplaces and quiet profiles are omitted until they are confirmed for public listing. Site pages that are not external live on <a href="/other">Other</a>.</p>
    <nav class="reading-toc" aria-label="On this page">
      ${toc}
    </nav>
${sections}
    <p class="foot"><a href="/">Home</a> · <a href="/other">Other</a> · <a href="/sites/contact">Contact</a></p>
  </main>
  <script src="/scripts/site-chrome.js" defer></script>
</body>
</html>
`;
}

function renderMarkdown(data) {
  const blocks = data.categories
    .map((c) => {
      const items = c.entries.map((e) => `- [${e.title}](${e.href}): ${e.description}`).join("\n");
      return `## ${c.label}\n\n${items}`;
    })
    .join("\n\n");
  return `# Links\n\n${data.intro}\n\nHTML page: ${ORIGIN}/links\n\n${blocks}\n`;
}

function main() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, DATA), "utf8"));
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
      console.error("links page stale. Run: node scripts/build-links.js");
      process.exit(1);
    }
    console.log(`links directory up to date (${data.categories.reduce((n, c) => n + c.entries.length, 0)} entries)`);
    return;
  }
  fs.mkdirSync(path.join(ROOT, OUT_DIR), { recursive: true });
  fs.writeFileSync(htmlPath, html);
  fs.writeFileSync(mdPath, md);
  console.log(`Wrote ${OUT_DIR}/index.html and index.md`);
}

main();
