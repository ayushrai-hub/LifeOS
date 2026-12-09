#!/usr/bin/env node
/**
 * Build a deterministic public search index.
 *
 * Reads:  config/seo-pages.json, knowledge/portfolio/entries.json,
 *         knowledge/skills/catalog.json, knowledge/search/aliases.json,
 *         selected HTML/Markdown under sites/
 * Writes: data/search-index.json
 *         sites/search/index.json (same payload; public fetch target)
 *
 * Flags:  --check   exit 1 if generated files are stale
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const ORIGIN = "https://life.ayushrai.site";
const OUT_DATA = "data/search-index.json";
const OUT_PUBLIC = "sites/search/index.json";
const CHECK = process.argv.includes("--check");

const STOP = new Set(
  "a an the and or of to in on for with from by is are was were be been being this that these those it its as at into about where what who how can i show me find page pages website site".split(
    " "
  )
);

const EXTRA_DOCS = [
  {
    id: "home",
    path: "/",
    title: "Ayush Rai; Life and Work Blog Website",
    description: "Homepage. Personal knowledge system for Ayush Rai.",
    body: "life of ayush home doors about work projects skills contact story",
    type: "home",
    keywords: ["home", "ayush rai", "life of ayush"],
  },
  {
    id: "developers",
    path: "/developers/",
    title: "Developers",
    description: "Quickstart for the life.ayushrai.site API, sandbox, MCP, SDK, and CLI.",
    body: "OpenAPI auth oauth sandbox MCP Smithery jobs API SDK CLI agent discovery",
    type: "developers",
    keywords: ["api", "mcp", "openapi", "sdk", "developers"],
  },
  {
    id: "llms-txt",
    path: "/llms.txt",
    title: "llms.txt",
    description: "Agent index for this site: when to use it, start-here links, and grounding rules.",
    body: "agents markdown discovery story work skills autonomous ai",
    type: "developers",
    keywords: ["llms.txt", "agents"],
  },
  {
    id: "openapi",
    path: "/developers/openapi",
    title: "OpenAPI",
    description: "Human overview of the life.ayushrai.site OpenAPI document, with a link to openapi.json.",
    body: "openapi swagger api contract json",
    type: "developers",
    keywords: ["openapi", "api"],
  },
  {
    id: "auth",
    path: "/auth",
    title: "Auth",
    description: "Public-read bearer token flow for the life.ayushrai.site API.",
    body: "oauth register token public-read bearer authentication",
    type: "developers",
    keywords: ["auth", "oauth", "token"],
  },
  {
    id: "pricing",
    path: "/pricing",
    title: "Pricing",
    description: "Pricing notes for the free public-read API surface.",
    body: "free pricing public-read api",
    type: "developers",
    keywords: ["pricing", "free"],
  },
  {
    id: "mcp",
    path: "/mcp",
    title: "life.ayushrai.site MCP servers",
    description: "Official Model Context Protocol product and docs endpoints for life.ayushrai.site.",
    body: "model context protocol mcp servers product docs smithery registry",
    type: "developers",
    keywords: ["mcp", "model context protocol"],
  },
  {
    id: "sdk",
    path: "/sdk",
    title: "life.ayushrai.site SDK",
    description: "Official JavaScript, Python, and Go SDKs for the life.ayushrai.site API.",
    body: "sdk npm pypi javascript typescript python go life-ayushrai",
    type: "developers",
    keywords: ["sdk", "npm", "pypi"],
  },
  {
    id: "cli",
    path: "/cli",
    title: "life.ayushrai.site CLI",
    description: "Official life-ayushrai CLI for ask, sandbox, and jobs.",
    body: "cli command line life-ayushrai npm pypi",
    type: "developers",
    keywords: ["cli", "life-ayushrai"],
  },
  {
    id: "jobs-api",
    path: "/developers/jobs",
    title: "Jobs API",
    description: "Async jobs guide: POST returns 202 with a poll Location.",
    body: "jobs api 202 accepted location polling",
    type: "developers",
    keywords: ["jobs", "async", "api"],
  },
  {
    id: "sandbox",
    path: "/api/v1/sandbox/",
    title: "API sandbox",
    description: "Zero-auth sandbox for reading public facts.",
    body: "sandbox zero-auth public facts",
    type: "developers",
    keywords: ["sandbox", "api"],
  },
  {
    id: "site-search",
    path: "/sites/search",
    title: "Search",
    description: "Deterministic keyword search across this site. No LLM.",
    body: "find pages projects skills story navigation search index",
    type: "page",
    keywords: ["search", "find", "index"],
  },
  {
    id: "articles",
    path: "/articles",
    title: "Articles",
    description: "Engineering articles and notes with permanent URLs under /articles/<slug>.",
    body: "articles writing blog essays opinions architecture publication",
    type: "page",
    keywords: ["articles", "writing", "blog"],
  },
  {
    id: "other",
    path: "/other",
    title: "Other",
    description: "Directory of secondary pages kept off the minimal homepage.",
    body: "other directory secondary pages archive index sitemap browsing",
    type: "page",
    keywords: ["other", "directory", "index"],
  },
  {
    id: "links",
    path: "/links",
    title: "Links",
    description: "Public websites, booking, GitHub, products, and checked profiles.",
    body: "links profiles github booking portfolios platforms linktree",
    type: "page",
    keywords: ["links", "profiles", "github"],
  },
];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function write(rel, text) {
  const abs = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
}

function stripHtml(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMain(html) {
  const m = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  return stripHtml(m ? m[1] : html).slice(0, 1200);
}

function extractHeadings(html) {
  const out = [];
  const re = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let m;
  while ((m = re.exec(html))) {
    out.push(stripHtml(m[1]));
  }
  return out.slice(0, 12);
}

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9+/.\s-]+/g, " ")
    .split(/\s+/)
    .filter((t) => t && t.length > 1 && !STOP.has(t));
}

function loadJson(rel) {
  return JSON.parse(read(rel));
}

function pageExists(file) {
  return file && fs.existsSync(path.join(ROOT, file));
}

function buildDocs() {
  const seo = loadJson("config/seo-pages.json");
  const aliases = loadJson("knowledge/search/aliases.json");
  const portfolio = loadJson("knowledge/portfolio/entries.json");
  const skills = loadJson("knowledge/skills/catalog.json");
  const byPath = new Map();

  function upsert(doc) {
    const key = doc.path.replace(/\/+$/, "") || "/";
    const prev = byPath.get(key);
    if (!prev) {
      byPath.set(key, { ...doc, path: key === "/" ? "/" : doc.path });
      return;
    }
    prev.body = `${prev.body || ""} ${doc.body || ""}`.trim().slice(0, 1800);
    prev.keywords = [...new Set([...(prev.keywords || []), ...(doc.keywords || [])])];
    prev.headings = [...new Set([...(prev.headings || []), ...(doc.headings || [])])].slice(0, 16);
    if ((doc.description || "").length > (prev.description || "").length) prev.description = doc.description;
  }

  for (const p of seo.pages || []) {
    if (!p.path || !p.title) continue;
    let body = p.description || "";
    let headings = [];
    if (pageExists(p.file) && p.file.endsWith(".html")) {
      const html = read(p.file);
      body = `${body} ${extractMain(html)}`.trim();
      headings = extractHeadings(html);
    }
    upsert({
      id: p.path,
      path: p.path,
      title: p.title,
      description: p.description || "",
      body,
      headings,
      type: "page",
      keywords: tokenize(`${p.title} ${p.description || ""}`),
    });
  }

  for (const e of portfolio.entries || []) {
    const p = `/sites/projects-and-learning/${e.id}`;
    const text = [e.summary, e.problem, e.built, e.approach, e.learned, ...(e.stack || [])]
      .filter(Boolean)
      .join(" ");
    upsert({
      id: e.id,
      path: p,
      title: e.title,
      description: e.summary || "",
      body: text,
      headings: ["Problem", "What I built", "Approach", "Stack"],
      type: "project",
      status: e.status || "",
      keywords: tokenize(`${e.title} ${text} ${(e.stack || []).join(" ")}`),
    });
  }

  for (const d of skills.domains || []) {
    for (const row of d.rows || []) {
      const text = `${row.skill} ${row.application || ""} ${d.label}`;
      upsert({
        id: `skill-${d.id}-${row.skill}`,
        path: "/sites/skills",
        title: `${row.skill} (Skills)`,
        description: row.application || d.label,
        body: text,
        type: "skill",
        keywords: tokenize(text),
      });
    }
  }

  for (const doc of EXTRA_DOCS) upsert(doc);

  // Attach alias reverse index onto matching docs
  for (const [phrase, target] of Object.entries(aliases.phrases || {})) {
    const key = String(target).replace(/\/+$/, "") || "/";
    const doc = byPath.get(key) || byPath.get(target);
    if (!doc) continue;
    doc.aliases = [...new Set([...(doc.aliases || []), phrase])];
  }

  const docs = [...byPath.values()].map((d) => ({
    ...d,
    searchText: [d.title, d.description, ...(d.headings || []), d.body, ...(d.aliases || []), ...(d.keywords || [])]
      .join(" ")
      .toLowerCase(),
  }));

  return {
    generated_at: new Date().toISOString().slice(0, 10),
    origin: ORIGIN,
    version: 1,
    doc_count: docs.length,
    aliases: aliases.phrases || {},
    keyword_groups: aliases.keywords || {},
    docs,
  };
}

function fingerprint(payload) {
  const { generated_at, ...rest } = payload;
  return crypto.createHash("sha256").update(JSON.stringify(rest)).digest("hex");
}

function main() {
  const index = buildDocs();
  const json = `${JSON.stringify(index)}\n`;
  if (CHECK) {
    for (const rel of [OUT_DATA, OUT_PUBLIC]) {
      if (!fs.existsSync(path.join(ROOT, rel))) {
        console.error(`Missing ${rel}`);
        process.exit(1);
      }
      const existing = JSON.parse(read(rel));
      if (fingerprint(existing) !== fingerprint(index)) {
        console.error(`${rel} is stale. Run: node scripts/build-search-index.js`);
        process.exit(1);
      }
    }
    console.log(`search index up to date (${index.doc_count} docs, ${fingerprint(index).slice(0, 12)})`);
    return;
  }
  write(OUT_DATA, json);
  write(OUT_PUBLIC, json);
  console.log(`Wrote ${OUT_DATA} and ${OUT_PUBLIC} (${index.doc_count} docs)`);
}

main();
