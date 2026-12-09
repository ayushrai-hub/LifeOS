#!/usr/bin/env node
/**
 * Write a markdown twin next to each sites HTML page so agents can fetch
 * full page content as text/markdown. Skips the homepage (build-home.js)
 * and does not overwrite hand-written rich twins.
 *
 * Usage:
 *   node scripts/build-markdown-twins.js
 *   node scripts/build-markdown-twins.js --check
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SITES = path.join(ROOT, "sites");
const ORIGIN = "https://life.ayushrai.site";
const CHECK = process.argv.includes("--check");
const STUB_MARK = "This markdown twin is for agents";

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs, out);
    else if (entry.name.endsWith(".html")) out.push(abs);
  }
}

function field(html, pattern) {
  const match = html.match(pattern);
  return match ? match[1].replace(/\s+/g, " ").trim() : "";
}

function decodeEntities(text) {
  return String(text || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(new RegExp(`&${"mdash"};|&${"ndash"};`, "gi"), "-");
}

function stripTags(html) {
  return decodeEntities(String(html || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function publicUrl(relHtml) {
  const rel = relHtml.split(path.sep).join("/");
  if (rel.endsWith("/index.html")) return `${ORIGIN}/${rel.slice(0, -"index.html".length)}`.replace(/\/$/, "") || ORIGIN;
  if (rel.endsWith(".html")) return `${ORIGIN}/${rel.slice(0, -".html".length)}`;
  return `${ORIGIN}/${rel}`;
}

function alternatePath(relHtml) {
  const rel = relHtml.split(path.sep).join("/");
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}index.md`;
  if (rel.endsWith(".html")) return `/${rel.slice(0, -".html".length)}.md`;
  return `/${rel}.md`;
}

/** Convert main HTML into structured markdown (headings, lists, links, code, tables). */
function htmlMainToMarkdown(html) {
  let main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  let body = main ? main[1] : html;
  body = body
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, "")
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, "");

  body = body.replace(/<pre\b[^>]*><code\b[^>]*>([\s\S]*?)<\/code><\/pre>/gi, (_, code) => {
    return `\n\`\`\`\n${decodeEntities(code.replace(/<[^>]+>/g, "")).replace(/\n+$/, "")}\n\`\`\`\n\n`;
  });
  body = body.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, code) => `\`${stripTags(code)}\``);
  body = body.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, text) => {
    const label = stripTags(text) || href;
    return `[${label}](${href})`;
  });
  body = body.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, text) => {
    return `\n${"#".repeat(Number(level))} ${stripTags(text)}\n\n`;
  });
  body = body.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, text) => `- ${stripTags(text)}\n`);
  body = body.replace(/<\/?(ul|ol)\b[^>]*>/gi, "\n");
  body = body.replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, (_, row) => {
    const cells = [...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => stripTags(m[1]));
    if (!cells.length) return "";
    return `| ${cells.join(" | ")} |\n`;
  });
  body = body.replace(/<\/?(table|thead|tbody)\b[^>]*>/gi, "\n");
  body = body.replace(/<\/p>/gi, "\n\n");
  body = body.replace(/<br\s*\/?>/gi, "\n");
  body = body.replace(/<[^>]+>/g, " ");
  body = decodeEntities(body);
  body = body
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  return body;
}

function isRichTwin(text) {
  if (!text) return false;
  if (text.includes(STUB_MARK)) return false;
  // Hand-written or previously extracted content with real sections.
  return text.length > 400 && /^# /m.test(text) && (text.match(/^## /gm) || []).length >= 1;
}

function buildTwin(absHtml) {
  const rel = path.relative(ROOT, absHtml);
  const html = fs.readFileSync(absHtml, "utf8");
  const title = field(html, /<title>([^<]+)<\/title>/i) || "Ayush Rai";
  const description = field(html, /<meta name="description" content="([^"]+)"/i);
  const url = publicUrl(rel);
  const mdAlt = alternatePath(rel);
  const extracted = htmlMainToMarkdown(html);
  const heading = title.split(";")[0].trim() || "Ayush Rai";
  const content =
    extracted && extracted.length > 80
      ? extracted.startsWith("# ")
        ? extracted
        : `# ${heading}\n\n${extracted}`
      : `# ${heading}\n\n${description ? `${description}\n\n` : ""}`;

  return [
    content.trim(),
    "",
    `HTML page: ${url}`,
    `Markdown twin: ${ORIGIN}${mdAlt.startsWith("/") ? mdAlt : `/${mdAlt}`}`,
    "",
  ].join("\n");
}

function main() {
  const files = [];
  walk(SITES, files);
  let wrote = 0;
  let skipped = 0;
  let missing = 0;
  for (const abs of files) {
    const rel = path.relative(ROOT, abs);
    if (rel === path.join("sites", "www", "index.html")) continue;
    const mdPath = abs.replace(/\.html$/, ".md");
    const existing = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, "utf8") : "";
    if (isRichTwin(existing)) {
      skipped += 1;
      continue;
    }
    const next = buildTwin(abs);
    if (CHECK) {
      if (!existing || existing.trim() !== next.trim()) missing += 1;
      continue;
    }
    fs.writeFileSync(mdPath, next);
    wrote += 1;
  }
  if (CHECK) {
    if (missing) {
      console.error(`${missing} markdown twin(s) stale or missing. Run: npm run build:markdown`);
      process.exit(1);
    }
    console.log(`markdown twins up to date (skipped rich=${skipped})`);
    return;
  }
  console.log(`Wrote ${wrote} markdown twins under sites/ (preserved rich=${skipped})`);
}

main();
