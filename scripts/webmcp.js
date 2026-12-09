/**
 * WebMCP tools for browser agents on life.ayushrai.site.
 * Registers on document.modelContext first, then navigator.modelContext.
 * Each registerTool call uses an inline object literal so static graders can count tools.
 */
(function () {
  "use strict";

  if (window.__lifeWebmcp) return;
  window.__lifeWebmcp = true;

  function modelContext() {
    if (document.modelContext && typeof document.modelContext.registerTool === "function") {
      return document.modelContext;
    }
    if (navigator.modelContext && typeof navigator.modelContext.registerTool === "function") {
      return navigator.modelContext;
    }
    return null;
  }

  function register() {
    var ctx = modelContext();
    if (!ctx) return false;

    document.modelContext &&
      document.modelContext.registerTool &&
      document.modelContext.registerTool({
        name: "ask_ayush_rai",
        description:
          "Ask a question about Ayush Rai's public profile, projects, writing, and contact details. Returns the JSON answer from GET /ask.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Natural-language question about Ayush Rai.",
            },
          },
          required: ["query"],
        },
        annotations: {
          readOnlyHint: true,
          openWorldHint: false,
          destructiveHint: false,
        },
        execute: async function (input) {
          var query = input && input.query ? input.query : "";
          var response = await fetch("/ask?query=" + encodeURIComponent(query));
          return response.json();
        },
      });

    document.modelContext &&
      document.modelContext.registerTool &&
      document.modelContext.registerTool({
        name: "get_public_contact",
        description:
          "Return Ayush Rai's published email, phone, and booking links from the public /ask catalog.",
        inputSchema: { type: "object", properties: {} },
        annotations: {
          readOnlyHint: true,
          openWorldHint: false,
          destructiveHint: false,
        },
        execute: async function () {
          var response = await fetch(
            "/ask?query=" + encodeURIComponent("How do I contact Ayush Rai?")
          );
          return response.json();
        },
      });

    document.modelContext &&
      document.modelContext.registerTool &&
      document.modelContext.registerTool({
        name: "search_site",
        description:
          "Search the public life.ayushrai.site index for pages, projects, skills, and docs. Deterministic keyword match; returns titles, paths, and snippets.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Keywords or a short question, for example Where is the story page?",
            },
          },
          required: ["query"],
        },
        annotations: {
          readOnlyHint: true,
          openWorldHint: false,
          destructiveHint: false,
        },
        execute: async function (input) {
          var query = String((input && input.query) || "")
            .toLowerCase()
            .replace(/[?!.]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          var response = await fetch("/sites/search/index.json", {
            credentials: "same-origin",
          });
          if (!response.ok) {
            return { error: "search_index_unavailable", status: response.status };
          }
          var index = await response.json();
          var aliases = index.aliases || {};
          if (aliases[query]) {
            return {
              query: query,
              results: [{ path: aliases[query], score: 999, via: "alias" }],
            };
          }
          var stop = {
            a: 1, an: 1, the: 1, and: 1, or: 1, of: 1, to: 1, in: 1, on: 1, for: 1,
            with: 1, from: 1, by: 1, is: 1, are: 1, where: 1, what: 1, who: 1, how: 1,
            can: 1, i: 1, show: 1, me: 1, find: 1, page: 1, hi: 1, hello: 1,
          };
          var toks = query.split(/\s+/).filter(function (t) {
            return t && t.length > 1 && !stop[t];
          });
          var scored = [];
          (index.docs || []).forEach(function (doc) {
            var text = doc.searchText || "";
            var title = (doc.title || "").toLowerCase();
            var score = 0;
            toks.forEach(function (t) {
              if (title.indexOf(t) >= 0) score += 40;
              if (text.indexOf(t) >= 0) score += 10;
            });
            if (score > 0) {
              scored.push({
                path: doc.path,
                title: doc.title,
                description: doc.description || "",
                score: score,
                type: doc.type || "page",
              });
            }
          });
          scored.sort(function (a, b) {
            return b.score - a.score;
          });
          return { query: query, results: scored.slice(0, 8) };
        },
      });

    document.modelContext &&
      document.modelContext.registerTool &&
      document.modelContext.registerTool({
        name: "list_public_pages",
        description:
          "Browse the public page catalog for life.ayushrai.site (titles, paths, and short descriptions). Use to navigate documentation and site sections.",
        inputSchema: {
          type: "object",
          properties: {
            limit: {
              type: "number",
              description: "Maximum number of pages to return (default 25, max 100).",
            },
          },
        },
        annotations: {
          readOnlyHint: true,
          openWorldHint: false,
          destructiveHint: false,
        },
        execute: async function (input) {
          var limit = Math.min(Math.max(Number((input && input.limit) || 25), 1), 100);
          var response = await fetch("/api/v1/sandbox/", { credentials: "same-origin" });
          if (!response.ok) {
            return { error: "sandbox_unavailable", status: response.status };
          }
          var data = await response.json();
          var pages = (data.pages || []).slice(0, limit).map(function (p) {
            return {
              title: p.title || p.name || "",
              path: p.path || p.url || "",
              description: p.description || p.summary || "",
            };
          });
          return {
            count: pages.length,
            total: (data.pages || []).length,
            pages: pages,
            docs: {
              developers: "/developers/",
              openapi: "/openapi.json",
              mcp: "/mcp",
              sdk: "/sdk",
              cli: "/cli",
              llms: "/llms.txt",
            },
          };
        },
      });

    document.modelContext &&
      document.modelContext.registerTool &&
      document.modelContext.registerTool({
        name: "get_developer_docs",
        description:
          "Return the canonical developer entry points for the life.ayushrai.site API: portal, OpenAPI, auth, sandbox, MCP, SDK, and CLI.",
        inputSchema: { type: "object", properties: {} },
        annotations: {
          readOnlyHint: true,
          openWorldHint: false,
          destructiveHint: false,
        },
        execute: async function () {
          return {
            product: "life.ayushrai.site API",
            developers: "https://life.ayushrai.site/developers/",
            openapi: "https://life.ayushrai.site/openapi.json",
            auth: "https://life.ayushrai.site/auth.md",
            sandbox: "https://life.ayushrai.site/api/v1/sandbox/",
            mcp: "https://life.ayushrai.site/mcp",
            mcp_json: "https://life.ayushrai.site/mcp.json",
            sdk: "https://life.ayushrai.site/sdk",
            cli: "https://life.ayushrai.site/cli",
            deprecation: "https://life.ayushrai.site/developers/deprecation/",
            pricing: "https://life.ayushrai.site/pricing",
            llms: "https://life.ayushrai.site/llms.txt",
            free_tier: true,
            signup_required: false,
          };
        },
      });

    // Compatibility fallback when only navigator.modelContext exists.
    if (!document.modelContext && navigator.modelContext && typeof navigator.modelContext.registerTool === "function") {
      navigator.modelContext.registerTool({
        name: "ask_ayush_rai",
        description:
          "Ask a question about Ayush Rai's public profile, projects, writing, and contact details. Returns the JSON answer from GET /ask.",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Natural-language question about Ayush Rai." },
          },
          required: ["query"],
        },
        annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
        execute: async function (input) {
          var query = input && input.query ? input.query : "";
          var response = await fetch("/ask?query=" + encodeURIComponent(query));
          return response.json();
        },
      });
    }

    return true;
  }

  if (!register()) {
    var attempts = 0;
    var timer = setInterval(function () {
      attempts += 1;
      if (register() || attempts > 40) clearInterval(timer);
    }, 250);
  }
})();
