#!/usr/bin/env node
/**
 * Build the Articles publication section from knowledge/articles/*.md
 *
 * Writes:
 *   sites/articles/index.html|md|json
 *   sites/articles/<slug>/index.html|md
 *
 * Flags: --check
 */
const fs = require("fs");
const path = require("path");
const { loomFigureHtml, parseLoom } = require("./lib/loom");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "knowledge", "articles");
const OUT = path.join(ROOT, "sites", "articles");
const ORIGIN = "https://life.ayushrai.site";
const STYLESHEET = "/styles/site.css?v=20261209pub";
const CHECK = process.argv.includes("--check");

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseFrontMatter(raw) {
  const text = String(raw).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (!text.startsWith("---")) return { meta: {}, body: text };
  const end = text.indexOf("\n---", 3);
  if (end === -1) return { meta: {}, body: text };
  const fm = text.slice(3, end).trim();
  const body = text.slice(end + 4).replace(/^\s+/, "");
  const meta = {};
  for (const line of fm.split("\n")) {
    const m = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim();
    if (val === "null") val = null;
    else if (val.startsWith("[") && val.endsWith("]")) {
      val = val
        .slice(1, -1)
        .split(",")
        .map((x) => x.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else {
      val = val.replace(/^["']|["']$/g, "");
    }
    meta[key] = val;
  }
  return { meta, body };
}

function readingTime(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function mdToHtml(md) {
  let text = md.replace(/^#\s+.+\n+/, "");
  // Loom shortcodes
  text = text.replace(/\{\{loom:([^}|]+)(?:\|([^}|]*))?(?:\|([^}]*))?\}\}/g, (_, id, caption, learn) => {
    return loomFigureHtml(
      { url: id.trim(), caption: (caption || "").trim(), learn: (learn || "").trim() },
      { title: "Embedded Loom", captionFallback: "Loom walkthrough" }
    );
  });
  const lines = text.split("\n");
  const out = [];
  let inCode = false;
  let inList = false;
  let para = [];
  const flushPara = () => {
    if (!para.length) return;
    out.push(`<p>${inline(para.join(" "))}</p>`);
    para = [];
  };
  const flushList = () => {
    if (!inList) return;
    out.push("</ul>");
    inList = false;
  };
  for (const line of lines) {
    if (line.startsWith("```")) {
      flushPara();
      flushList();
      if (!inCode) {
        out.push("<pre><code>");
        inCode = true;
      } else {
        out.push("</code></pre>");
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      out.push(`${escapeHtml(line)}\n`);
      continue;
    }
    if (/^##\s+/.test(line)) {
      flushPara();
      flushList();
      const t = line.replace(/^##\s+/, "");
      const id = slugify(t);
      out.push(`<h2 id="${id}">${escapeHtml(t)}</h2>`);
      continue;
    }
    if (/^###\s+/.test(line)) {
      flushPara();
      flushList();
      const t = line.replace(/^###\s+/, "");
      out.push(`<h3 id="${slugify(t)}">${escapeHtml(t)}</h3>`);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flushPara();
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${inline(line.replace(/^[-*]\s+/, ""))}</li>`);
      continue;
    }
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    if (line.startsWith("<figure") || line.startsWith("<p class=\"muted")) {
      flushPara();
      flushList();
      out.push(line);
      continue;
    }
    para.push(line.trim());
  }
  flushPara();
  flushList();
  if (inCode) out.push("</code></pre>");
  return out.join("\n");
}

function inline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function shell({ title, description, urlPath, body, mdHref, crumbs }) {
  const crumbHtml = (crumbs || [])
    .map((c, i) => (i === crumbs.length - 1 ? escapeHtml(c.label) : `<a href="${c.href}">${escapeHtml(c.label)}</a>`))
    .join(" / ");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${ORIGIN}${urlPath}">
  <link rel="alternate" type="text/markdown" href="${ORIGIN}${mdHref}">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${ORIGIN}${urlPath}">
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
  <div class="article-progress" id="article-progress" hidden></div>
  <a class="skip-link" href="#content">Skip to content</a>
  <main id="content" class="page knowledge-page article-page">
    <nav class="section-label" aria-label="Breadcrumb">${crumbHtml}</nav>
${body}
  </main>
  <script src="/scripts/site-chrome.js" defer></script>
  <script src="/scripts/article-reading.js" defer></script>
</body>
</html>
`;
}

function loadArticles() {
  if (!fs.existsSync(SRC)) return [];
  return fs
    .readdirSync(SRC)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .map((f) => {
      const raw = fs.readFileSync(path.join(SRC, f), "utf8");
      const { meta, body } = parseFrontMatter(raw);
      const slug = meta.slug || slugify(meta.title || f.replace(/\.md$/, ""));
      const status = meta.status || "draft";
      return {
        file: f,
        slug,
        status,
        title: meta.title || slug,
        description: meta.description || "",
        date: meta.date || "",
        updated: meta.updated || meta.date || "",
        categories: meta.categories || [],
        tags: meta.tags || [],
        related_projects: meta.related_projects || [],
        related_skills: meta.related_skills || [],
        body,
        minutes: readingTime(body),
      };
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function relatedHtml(article) {
  const bits = [];
  for (const id of article.related_projects || []) {
    bits.push(`<li><a href="/sites/projects-and-learning/${escapeHtml(id)}">${escapeHtml(id)}</a> (project)</li>`);
  }
  for (const sk of article.related_skills || []) {
    bits.push(`<li><a href="/sites/skills">${escapeHtml(sk)}</a> (skill)</li>`);
  }
  if (!bits.length) return "";
  return `
    <aside class="related-panel" aria-labelledby="related">
      <h2 id="related">Related</h2>
      <ul>${bits.join("")}</ul>
    </aside>`;
}

function renderArticle(article, siblings) {
  const idx = siblings.findIndex((a) => a.slug === article.slug);
  const prev = idx < siblings.length - 1 ? siblings[idx + 1] : null;
  const next = idx > 0 ? siblings[idx - 1] : null;
  const htmlBody = mdToHtml(article.body);
  const headings = [...article.body.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1]);
  const toc =
    headings.length >= 2
      ? `<nav class="article-toc" aria-label="On this page"><strong>On this page</strong><ul>${headings
          .map((h) => `<li><a href="#${slugify(h)}">${escapeHtml(h)}</a></li>`)
          .join("")}</ul></nav>`
      : "";
  const nav = `
    <p class="foot">
      ${prev ? `<a href="/articles/${prev.slug}">← ${escapeHtml(prev.title)}</a>` : ""}
      ${prev && next ? " · " : ""}
      ${next ? `<a href="/articles/${next.slug}">${escapeHtml(next.title)} →</a>` : ""}
      ${(prev || next) ? " · " : ""}
      <a href="/articles">All articles</a>
    </p>`;
  const body = `    <p class="kicker">Article</p>
    <h1>${escapeHtml(article.title)}</h1>
    <p class="article-meta">${escapeHtml(article.date)}${article.minutes ? ` · ${article.minutes} min read` : ""}${(article.categories || []).length ? ` · ${escapeHtml(article.categories.join(", "))}` : ""}</p>
${toc}
${htmlBody}
${relatedHtml(article)}
${nav}`;
  return shell({
    title: `${article.title}; Ayush Rai`,
    description: article.description || article.title,
    urlPath: `/articles/${article.slug}`,
    mdHref: `/articles/${article.slug}/index.md`,
    crumbs: [
      { label: "Home", href: "/" },
      { label: "Articles", href: "/articles" },
      { label: article.title, href: `/articles/${article.slug}` },
    ],
    body,
  });
}

function renderIndex(published) {
  const items = published.length
    ? published
        .map(
          (a) => `      <li>
        <p class="article-index__title"><a href="/articles/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a></p>
        <p class="article-index__meta">${escapeHtml(a.date)} · ${a.minutes} min${(a.categories || []).length ? ` · ${escapeHtml(a.categories.join(", "))}` : ""}</p>
        <p>${escapeHtml(a.description)}</p>
      </li>`
        )
        .join("\n")
    : `      <li><p class="muted">No published articles yet. Drafts live in <code>knowledge/articles/</code>. Run <code>npm run article:new</code> to start one.</p></li>`;

  const body = `    <p class="kicker">Writing</p>
    <h1>Articles</h1>
    <p class="tagline">Engineering approaches, architecture notes, experiments, and opinions. Each piece has a permanent URL under <code>/articles/&lt;slug&gt;</code>.</p>
    <p>Authoring is Markdown in the LifeOS repository (<a href="https://github.com/ayushrai-hub/LifeOS/tree/main/knowledge/articles">knowledge/articles</a>). Drafts stay off this index until <code>status: published</code>.</p>
    <ul class="article-index">
${items}
    </ul>
    <p class="foot"><a href="/">Home</a> · <a href="/sites/writing">Writing hub</a> · <a href="/sites/projects-and-learning">Projects</a> · <a href="/sites/skills">Skills</a></p>`;

  return shell({
    title: "Articles; Ayush Rai",
    description: "Engineering articles and notes from Ayush Rai on life.ayushrai.site.",
    urlPath: "/articles",
    mdHref: "/articles/index.md",
    crumbs: [
      { label: "Home", href: "/" },
      { label: "Articles", href: "/articles" },
    ],
    body,
  });
}

function writeIfChanged(abs, content) {
  if (CHECK) {
    if (!fs.existsSync(abs) || fs.readFileSync(abs, "utf8") !== content) {
      console.error(`stale: ${path.relative(ROOT, abs)}`);
      return false;
    }
    return true;
  }
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return true;
}

function main() {
  const all = loadArticles();
  const published = all.filter((a) => a.status === "published");
  let ok = true;

  ok = writeIfChanged(path.join(OUT, "index.html"), renderIndex(published)) && ok;
  ok =
    writeIfChanged(
      path.join(OUT, "index.md"),
      `# Articles\n\n${published.map((a) => `- [${a.title}](${ORIGIN}/articles/${a.slug}): ${a.description}`).join("\n")}\n`
    ) && ok;
  ok =
    writeIfChanged(
      path.join(OUT, "index.json"),
      `${JSON.stringify(
        {
          generated_at: new Date().toISOString().slice(0, 10),
          count: published.length,
          articles: published.map((a) => ({
            title: a.title,
            slug: a.slug,
            url: `${ORIGIN}/articles/${a.slug}`,
            date: a.date,
            description: a.description,
            categories: a.categories,
            tags: a.tags,
            minutes: a.minutes,
          })),
        },
        null,
        2
      )}\n`
    ) && ok;

  for (const article of published) {
    const dir = path.join(OUT, article.slug);
    ok = writeIfChanged(path.join(dir, "index.html"), renderArticle(article, published)) && ok;
    ok =
      writeIfChanged(
        path.join(dir, "index.md"),
        `---\ntitle: ${article.title}\ncanonical: ${ORIGIN}/articles/${article.slug}\n---\n\n${article.body.trim()}\n`
      ) && ok;
  }

  // Validate loom shortcodes
  for (const a of all) {
    for (const m of a.body.matchAll(/\{\{loom:([^}|]+)/g)) {
      const parsed = parseLoom(m[1].trim());
      if (parsed && parsed.error) {
        console.error(`${a.file}: ${parsed.error}`);
        ok = false;
      }
    }
  }

  if (CHECK) {
    if (!ok) process.exit(1);
    console.log(`articles up to date (${published.length} published)`);
    return;
  }
  console.log(`Wrote articles index + ${published.length} published page(s)`);
}

main();
