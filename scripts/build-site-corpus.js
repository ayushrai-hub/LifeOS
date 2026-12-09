#!/usr/bin/env node
/**
 * Build a structured full-site scrape surface for agents:
 *   discovery/site.json  - index of every public markdown page
 *   discovery/site.md    - TOC + concatenated page bodies (size-capped)
 *
 * Usage:
 *   node scripts/build-site-corpus.js
 *   node scripts/build-site-corpus.js --check
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SITES = path.join(ROOT, "sites");
const OUT_JSON = path.join(ROOT, "discovery", "site.json");
const OUT_MD = path.join(ROOT, "discovery", "site.md");
const ORIGIN = "https://life.ayushrai.site";
const CHECK = process.argv.includes("--check");
const MAX_CORPUS_CHARS = 90000;

function walkMd(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMd(abs, out);
    else if (entry.name.endsWith(".md")) out.push(abs);
  }
}

function publicMarkdownUrl(relMd) {
  const rel = relMd.split(path.sep).join("/");
  // sites/www/index.md → /index.md
  if (rel === "sites/www/index.md") return `${ORIGIN}/index.md`;
  // sites/about/story/index.md → /about/story/index.md (and HTML is /about/story)
  if (rel.startsWith("sites/")) {
    const rest = rel.slice("sites/".length);
    const first = rest.split("/")[0];
    // Keep /sites/ prefix for paths that are only under sites in the public URL
    const rootAliases = new Set([
      "about",
      "developers",
      "privacy",
      "guides",
      "reference",
      "sandbox",
      "docs",
      "feeds",
      "mcp",
      "sdk",
      "cli",
      "resume",
      "auth",
      "pricing",
      "skills",
    ]);
    if (rootAliases.has(first)) return `${ORIGIN}/${rest}`;
    return `${ORIGIN}/sites/${rest}`;
  }
  return `${ORIGIN}/${rel}`;
}

function htmlUrlFromMd(relMd) {
  const mdUrl = publicMarkdownUrl(relMd);
  return mdUrl.replace(/\/index\.md$/, "").replace(/\.md$/, "") || ORIGIN;
}

function titleOf(text, fallback) {
  const m = text.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : fallback;
}

function main() {
  const files = [];
  walkMd(SITES, files);
  files.sort();

  const pages = [];
  for (const abs of files) {
    const rel = path.relative(ROOT, abs).split(path.sep).join("/");
    const text = fs.readFileSync(abs, "utf8");
    const title = titleOf(text, rel);
    const markdown_url = publicMarkdownUrl(rel);
    const html_url = htmlUrlFromMd(rel);
    pages.push({
      title,
      html_url,
      markdown_url,
      chars: text.length,
      path: rel,
    });
  }

  const generated_at = new Date().toISOString().slice(0, 10);
  const index = {
    generated_at,
    origin: ORIGIN,
    version: 1,
    page_count: pages.length,
    how_to_scrape: [
      "Prefer Accept: text/markdown on any HTML URL; middleware returns the markdown twin.",
      "Or fetch each markdown_url listed here.",
      "Or fetch /site.md for a concatenated corpus (capped).",
      "Or crawl /sitemap.xml and append /index.md for directory pages.",
    ],
    pages,
  };

  const jsonBody = `${JSON.stringify(index, null, 2)}\n`;

  const lines = [
    "# life.ayushrai.site full site corpus",
    "",
    `Generated: ${generated_at}. Structured index: ${ORIGIN}/site.json`,
    "",
    "This file concatenates public page markdown so agents can scrape one URL and receive plain text. Prefer per-page markdown twins when you need a single page. Do not invent facts beyond these pages.",
    "",
    "## How to scrape",
    "",
    "1. `GET /site.json` for the structured page list.",
    "2. `GET /site.md` for this corpus.",
    "3. Or send `Accept: text/markdown` (or a known AI crawler User-Agent) to any HTML page.",
    "4. Or walk `/sitemap.xml` and open each page's `index.md` twin.",
    "",
    `## Index (${pages.length} pages)`,
    "",
  ];
  for (const page of pages) {
    lines.push(`- [${page.title}](${page.markdown_url})`);
  }
  lines.push("", "---", "");

  let corpus = `${lines.join("\n")}\n`;
  let included = 0;
  for (const abs of files) {
    const rel = path.relative(ROOT, abs).split(path.sep).join("/");
    const text = fs.readFileSync(abs, "utf8").trim();
    const block = `\n\n## Page: ${publicMarkdownUrl(rel)}\n\n${text}\n`;
    if (corpus.length + block.length > MAX_CORPUS_CHARS) {
      corpus += `\n\n## Truncated\n\nCorpus capped at ${MAX_CORPUS_CHARS} characters. Remaining pages are listed in ${ORIGIN}/site.json and available as individual markdown twins.\n`;
      break;
    }
    corpus += block;
    included += 1;
  }
  corpus += `\n\n<!-- included ${included} of ${pages.length} pages -->\n`;

  if (CHECK) {
    const curJson = fs.existsSync(OUT_JSON) ? fs.readFileSync(OUT_JSON, "utf8") : "";
    const curMd = fs.existsSync(OUT_MD) ? fs.readFileSync(OUT_MD, "utf8") : "";
    // Compare page_count and that md starts correctly; allow date drift in generated_at by checking structure.
    const parsed = curJson ? JSON.parse(curJson) : null;
    if (!parsed || parsed.page_count !== pages.length || !curMd.startsWith("# life.ayushrai.site full site corpus")) {
      console.error("site corpus stale. Run: node scripts/build-site-corpus.js");
      process.exit(1);
    }
    console.log(`site corpus up to date (${pages.length} pages)`);
    return;
  }

  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, jsonBody);
  fs.writeFileSync(OUT_MD, corpus);
  console.log(`Wrote discovery/site.json (${pages.length} pages) and discovery/site.md (${corpus.length} chars, included ${included})`);
}

main();
