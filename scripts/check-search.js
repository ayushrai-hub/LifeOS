#!/usr/bin/env node
/**
 * Deterministic search test suite against sites/search/index.json.
 * Mirrors scoring rules in scripts/site-search.js (keep in sync).
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const INDEX = path.join(ROOT, "sites/search/index.json");

const STOP = {
  a: 1, an: 1, the: 1, and: 1, or: 1, of: 1, to: 1, in: 1, on: 1, for: 1,
  with: 1, from: 1, by: 1, is: 1, are: 1, was: 1, were: 1, be: 1, this: 1,
  that: 1, it: 1, its: 1, as: 1, at: 1, about: 1, where: 1, what: 1, who: 1,
  how: 1, can: 1, i: 1, show: 1, me: 1, find: 1, page: 1, pages: 1, website: 1,
  site: 1, please: 1, hi: 1, hello: 1, tell: 1, do: 1, you: 1, your: 1, have: 1,
  used: 1, use: 1,
};

function normalize(q) {
  return String(q || "")
    .toLowerCase()
    .replace(/[?!.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(q) {
  return normalize(q)
    .split(/\s+/)
    .filter((t) => t && t.length > 1 && !STOP[t]);
}

function findByPath(docs, p) {
  const key = String(p).replace(/\/+$/, "") || "/";
  for (const d of docs) {
    const dp = d.path.replace(/\/+$/, "") || "/";
    if (dp === key || d.path === p) return d;
  }
  return null;
}

function scoreDoc(doc, toks, raw, aliases, groups) {
  let score = 0;
  const title = (doc.title || "").toLowerCase();
  const pathL = (doc.path || "").toLowerCase();
  const text = doc.searchText || "";
  let aliasHit = false;

  if (aliases && aliases[raw] && aliases[raw].replace(/\/+$/, "") === (doc.path || "").replace(/\/+$/, "")) {
    score += 200;
    aliasHit = true;
  }
  if (doc.aliases) {
    for (const a of doc.aliases) {
      if (raw.indexOf(a) >= 0 || a === raw) {
        score += 120;
        aliasHit = true;
      }
    }
  }

  const GENERIC = { work: 1, about: 1, projects: 1, contact: 1, skills: 1, search: 1, home: 1, learning: 1 };
  for (const t of toks) {
    const titleExact = title === t || title.indexOf(t + ";") === 0;
    if (titleExact) score += GENERIC[t] && toks.length > 1 ? 25 : 100;
    else if (title.indexOf(t) >= 0) score += 55;
    if (pathL.indexOf(t) >= 0) score += 35;
    if (doc.keywords && doc.keywords.indexOf(t) >= 0) score += 25;
    if ((doc.headings || []).some((h) => h.toLowerCase().indexOf(t) >= 0)) score += 30;
    if (text.indexOf(t) >= 0) score += 12;
    if (t.length >= 3) {
      const parts = text.split(/\s+/);
      for (const p of parts) {
        if (p.indexOf(t) === 0 && p !== t) {
          score += 6;
          break;
        }
      }
    }
  }

  if (groups) {
    for (const g of Object.keys(groups)) {
      if (raw.indexOf(g) < 0 && toks.indexOf(g) < 0) continue;
      for (const syn of groups[g] || []) {
        if (text.indexOf(syn) >= 0) score += 18;
      }
      if (doc.type === "project") score += 20;
    }
  }

  if (doc.type === "project") score += 4;
  if (aliasHit && toks.length === 0) score += 50;
  return score;
}

function search(query, index) {
  const raw = normalize(query);
  if (!raw) return { results: [] };

  const aliases = index.aliases || {};
  const toks = tokens(raw);
  let aliasHit = null;
  if (aliases[raw]) {
    aliasHit = aliases[raw];
  } else {
    let bestLen = -1;
    for (const phrase of Object.keys(aliases)) {
      if (!phrase || phrase.indexOf(" ") < 0) continue;
      if (raw.indexOf(phrase) >= 0 && phrase.length > bestLen) {
        bestLen = phrase.length;
        aliasHit = aliases[phrase];
      }
    }
    if (!aliasHit) {
      const tokenHits = toks.filter((t) => !!aliases[t]);
      if (tokenHits.length === 1) aliasHit = aliases[tokenHits[0]];
    }
  }
  if (aliasHit) {
    const direct = findByPath(index.docs, aliasHit);
    if (direct) {
      return {
        results: [{ path: direct.path, title: direct.title, score: 999 }],
      };
    }
  }

  if (!toks.length) return { results: [] };

  const scored = [];
  for (const doc of index.docs) {
    const s = scoreDoc(doc, toks, raw, aliases, index.keyword_groups || {});
    if (s > 0) scored.push({ path: doc.path, title: doc.title, score: s });
  }
  scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return { results: scored.slice(0, 8) };
}

function pathKey(p) {
  return String(p).replace(/\/+$/, "") || "/";
}

const CASES = [
  {
    q: "Where is the story page?",
    expectTop: "/about/story",
    note: "story discoverability",
  },
  {
    q: "Hi, where is the story page?",
    expectTop: "/about/story",
    note: "greeting + story",
  },
  {
    q: "story",
    expectTop: "/about/story",
    note: "exact alias",
  },
  {
    q: "LangGraph",
    expectPathIncludes: "/sites/projects-and-learning/adaptive-rag",
    note: "LangGraph → Adaptive RAG",
  },
  {
    q: "Show me reinforcement learning projects",
    expectPathIncludes: "/sites/projects-and-learning/openai-rlhf",
    note: "RL synonym",
  },
  {
    q: "Where have you used LangGraph?",
    expectPathIncludes: "/sites/projects-and-learning/adaptive-rag",
    note: "used LangGraph phrasing",
  },
  {
    q: "What is MCP?",
    expectTop: "/mcp",
    note: "MCP docs",
  },
  {
    q: "SDK",
    expectTop: "/sdk",
    note: "SDK page",
  },
  {
    q: "CLI",
    expectTop: "/cli",
    note: "CLI page",
  },
  {
    q: "Show me GTM work",
    expectTop: "/sites/projects-and-learning/gtm-strato",
    note: "GTM",
  },
  {
    q: "contact",
    expectTop: "/sites/contact",
    note: "contact",
  },
  {
    q: "seoni",
    expectTop: "/about/story",
    note: "hometown → story",
  },
  {
    q: "xyzzy-not-a-real-page-999",
    expectEmpty: true,
    note: "missing keyword",
  },
  {
    q: "Massify",
    expectPathIncludes: "/sites/projects-and-learning/massify",
    note: "project title",
  },
  {
    q: "resume",
    expectTop: "/resume",
    note: "canonical resume",
  },
];

function main() {
  if (!fs.existsSync(INDEX)) {
    console.error("Missing sites/search/index.json. Run: npm run build:search");
    process.exit(1);
  }
  const index = JSON.parse(fs.readFileSync(INDEX, "utf8"));
  if (!index.docs || !index.docs.length) {
    console.error("Search index has no docs");
    process.exit(1);
  }

  let failed = 0;
  const t0 = process.hrtime.bigint();
  for (const c of CASES) {
    const start = process.hrtime.bigint();
    const { results } = search(c.q, index);
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const top = results[0];

    let ok = true;
    let detail = "";
    if (c.expectEmpty) {
      ok = results.length === 0;
      detail = ok ? "empty" : `got ${results.length} hits`;
    } else if (c.expectTop) {
      ok = top && pathKey(top.path) === pathKey(c.expectTop);
      detail = top ? `${top.path} (score ${top.score})` : "no results";
    } else if (c.expectPathIncludes) {
      ok = results.some((r) => pathKey(r.path) === pathKey(c.expectPathIncludes));
      detail = top
        ? `top=${top.path}; includes=${ok}`
        : "no results";
    }

    const status = ok ? "PASS" : "FAIL";
    if (!ok) failed += 1;
    console.log(`${status}  ${ms.toFixed(2)}ms  [${c.note}] "${c.q}" → ${detail}`);
  }
  const totalMs = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log(
    `\n${CASES.length - failed}/${CASES.length} passed in ${totalMs.toFixed(1)}ms over ${index.doc_count} docs`
  );
  if (failed) process.exit(1);
}

main();
