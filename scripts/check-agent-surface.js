#!/usr/bin/env node
/**
 * Local checks for the agent surface. Does not hit the network.
 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
let failed = 0;

function check(name, fn) {
  try {
    fn();
    console.log(`OK: ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`FAIL: ${name}`);
    console.log(String(err && err.stack ? err.stack : err));
  }
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function json(rel) {
  return JSON.parse(read(rel));
}

function invoke(handler, { method = "GET", url = "/", headers = {}, body = "", query = {} } = {}) {
  return new Promise((resolve) => {
    const req = {
      method,
      url,
      headers,
      query,
      body: undefined,
      on(event, cb) {
        if (event === "data" && body) cb(Buffer.from(body));
        if (event === "end") cb();
      },
    };
    const res = {
      statusCode: 200,
      headers: {},
      body: "",
      setHeader(key, value) {
        this.headers[key.toLowerCase()] = value;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(obj) {
        this.body = JSON.stringify(obj);
        resolve(this);
      },
      send(value) {
        this.body = value;
        resolve(this);
      },
      end(value) {
        if (value) this.body += value;
        resolve(this);
      },
      write(value) {
        this.body += value;
      },
    };
    Promise.resolve(handler(req, res)).catch((err) => {
      failed += 1;
      console.log(err);
      resolve(res);
    });
  });
}

async function main() {
  const { decide, prefersMarkdown, markdownDestination } = await import("../agent/negotiate.mjs");
  const { classifyClient } = await import("../agent/client-class.mjs");

  check("homepage markdown negotiation", () => {
    assert.equal(decide({ pathname: "/", accept: "text/markdown" }).action, "markdown");
    assert.equal(decide({ pathname: "/", accept: "text/html", userAgent: "ClaudeBot/1.0" }).action, "markdown");
    assert.equal(decide({ pathname: "/", accept: "*/*", userAgent: "Claude-User" }).action, "markdown");
    assert.equal(decide({ pathname: "/", accept: "*/*", userAgent: "Perplexity-User" }).action, "markdown");
    assert.equal(decide({ pathname: "/", mode: "agent", accept: "text/html" }).action, "agent-view");
    assert.equal(decide({ pathname: "/", mode: "agent", accept: "*/*" }).action, "agent-view");
    assert.equal(decide({ pathname: "/", mode: "agent", accept: "" }).action, "agent-view");
    assert.equal(decide({ pathname: "/", mode: "agent", accept: "application/json" }).action, "json");
    assert.equal(decide({ pathname: "/", mode: "agent", accept: "application/json, text/plain, */*" }).action, "json");
    assert.equal(decide({ pathname: "/", mode: "agent", accept: "text/html", format: "json" }).action, "json");
    assert.equal(decide({ pathname: "/", mode: "agent", accept: "text/html,application/json;q=0.9" }).action, "agent-view");
    assert.equal(decide({ pathname: "/", accept: "text/html", userAgent: "Mozilla/5.0" }).action, "home");
    // /sites/www is redirected in middleware; negotiate treats it as non-home for HTML.
    assert.equal(decide({ pathname: "/sites/www/", accept: "text/html" }).action, "ignore");
    assert.equal(decide({ pathname: "/", accept: "text/html,application/xhtml+xml,*/*;q=0.8" }).action, "home");
    assert.equal(decide({ pathname: "/", accept: "text/markdown;q=0.1, text/html" }).action, "home");
  });

  check("site-wide markdown negotiation", () => {
    const story = decide({ pathname: "/about/story", accept: "text/markdown" });
    assert.equal(story.action, "markdown");
    assert.equal(story.destination, "/sites/about/story/index.md");
    const bot = decide({ pathname: "/sites/contact", accept: "text/html", userAgent: "ClaudeBot/1.0" });
    assert.equal(bot.action, "markdown");
    assert.equal(bot.destination, "/sites/contact/index.md");
    assert.equal(decide({ pathname: "/about/story", accept: "text/html", userAgent: "Mozilla/5.0" }).action, "ignore");
    assert.equal(markdownDestination("/developers"), "/sites/developers/index.md");
    assert.equal(markdownDestination("/api/v1/sandbox"), null);
  });

  check("client classification", () => {
    assert.equal(classifyClient({ userAgent: "ClaudeBot/1.0" }).class, "agent");
    assert.equal(classifyClient({ accept: "text/markdown" }).class, "agent");
    assert.equal(classifyClient({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/120.0.0.0" }).class, "human");
    assert.equal(classifyClient({ userAgent: "curl/8.0" }).class, "other");
  });

  check("Accept media-type parsing", () => {
    assert.equal(prefersMarkdown("text/markdown"), true);
    assert.equal(prefersMarkdown("text/html"), false);
    assert.equal(prefersMarkdown("*/*"), false);
    assert.equal(prefersMarkdown("text/markdown, text/html;q=0.9"), true);
    assert.equal(prefersMarkdown("text/html, text/markdown;q=0.8"), false);
    assert.equal(prefersMarkdown(""), false);
  });

  check("site corpus exists", () => {
    assert.match(read("discovery/site.md"), /^# life\.ayushrai\.site full site corpus/m);
    const site = JSON.parse(read("discovery/site.json"));
    assert.ok(site.page_count >= 50);
    assert.ok(Array.isArray(site.pages));
    assert.match(read("llms.txt"), /site\.json/);
    assert.match(read("llms.txt"), /site\.md/);
    assert.ok(fs.existsSync(path.join(ROOT, "sites/developers/traffic/index.html")));
    assert.ok(fs.existsSync(path.join(ROOT, "api/traffic.js")));
  });

  check("llms.txt is a real index", () => {
    const text = read("llms.txt");
    assert.ok(text.startsWith("# "));
    assert.ok(text.length >= 100 && text.length < 30000);
    assert.match(text, /\[.+\]\(https?:\/\/.+\)/);
    assert.match(text, /When to use this site/i);
    assert.match(text, /How agents should scrape and answer/i);
    assert.match(text, /sitemap\.xml/);
    assert.match(text, /\/docs\/llms\.txt/);
    assert.match(text, /\/api\/llms\.txt/);
    assert.match(text, /\/developers\/llms\.txt/);
  });

  check("sitemap.xml is valid", () => {
    const xml = read("sitemap.xml");
    assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
    assert.match(xml, /<loc>https:\/\/life\.ayushrai\.site\/<\/loc>/);
    assert.match(xml, /<loc>https:\/\/life\.ayushrai\.site\/about\/?<\/loc>/);
    assert.match(xml, /<loc>https:\/\/life\.ayushrai\.site\/sites\/contact\/?<\/loc>/);
    assert.match(xml, /<loc>https:\/\/life\.ayushrai\.site\/privacy\/?<\/loc>/);
    assert.match(xml, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    assert.ok(locs.length >= 10);
    assert.equal(new Set(locs).size, locs.length);
    assert.ok(locs.every((loc) => loc.startsWith("https://life.ayushrai.site/")));
  });

  check("auth.md structure", () => {
    const text = read("discovery/auth.md");
    assert.match(text, /^# Authentication$/m);
    assert.ok(text.length > 200);
    for (const heading of ["Discover", "Pick a method", "Register", "Claim", "Exchange", "Use the access_token", "Errors", "Revocation"]) {
      assert.match(text, new RegExp(`^## ${heading}$`, "m"));
    }
    for (const word of ["agent_auth", "identity_endpoint", "identity_assertion", "service_auth", "id-jag", "WWW-Authenticate"]) {
      assert.ok(text.includes(word), word);
    }
  });

  check("discovery documents", () => {
    const ard = json(".well-known/ard.json");
    assert.equal(ard.specVersion, "1.0");
    assert.ok(ard.entries.length >= 2);
    assert.ok(ard.entries.every((entry) => entry.identifier && entry.displayName && entry.type && entry.url));
    const card = json("mcp/product/server-card");
    assert.equal(card.$schema, "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json");
    assert.equal(card.name, "site.ayushrai.life/product");
    assert.ok(card.description.length <= 100);
    assert.ok(card.remotes[0].url.startsWith("https://life.ayushrai.site/mcp/"));
    assert.equal(card.tools, undefined);
    const openapi = json("discovery/openapi.json");
    assert.ok(openapi.components.schemas.ErrorResponse);
    assert.ok(openapi.components.schemas.AskResponse);
    assert.ok(openapi.paths["/api/v1/batch"]);
    assert.ok(openapi.paths["/api/v1/jobs"]);
    assert.ok(openapi.paths["/api/v1/jobs"].post);
    assert.ok(openapi.paths["/api/v1/jobs"].get);
    assert.ok(openapi.paths["/api/v1/jobs"].post.responses["202"]);
    assert.ok(openapi.paths["/api/v1/jobs/{job_id}"]);
    assert.ok(openapi.components.schemas.JobAccepted);
    assert.ok(openapi.components.schemas.JobCompleted);
    const skills = json(".well-known/agent-skills/index.json");
    assert.ok(skills.skills.every((skill) => skill.name && skill.description && skill.type === "skill-md" && skill.digest.startsWith("sha256:")));
    assert.match(read("discovery/auth.md"), /^# Authentication\r?\n/);
    assert.match(skills.when_to_use, /When to use this/);
    const aiCatalog = json(".well-known/ai-catalog.json");
    assert.ok(Array.isArray(aiCatalog.entries));
    const catalog = json("agent/linkset.json");
    assert.ok(Array.isArray(catalog.linkset));
    const prm = json(".well-known/oauth-protected-resource");
    assert.ok(prm.resource && prm.authorization_servers.length);
    const as = json(".well-known/oauth-authorization-server");
    assert.deepEqual(as.agent_auth.identity_types_supported, ["anonymous", "identity_assertion", "service_auth"]);
    assert.ok(as.agent_auth.identity_assertion.assertion_types_supported[0].includes("id-jag"));
    const bots = json(".well-known/http-message-signatures-directory");
    assert.equal(bots.keys[0].kty, "OKP");
    assert.equal(bots.keys[0].crv, "Ed25519");
    assert.ok(bots.keys[0].kid && bots.keys[0].nbf && bots.keys[0].exp);
    const plugin = json("plugin.json");
    assert.equal(plugin.$schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
    assert.ok(plugin.name);
    assert.match(read("robots.txt"), /^schemamap:\s+https:\/\/life\.ayushrai\.site\/schemamap\.xml/m);
    assert.match(read("sitemap.xml"), /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    assert.match(read("sites/www/index.md"), /^# /m);
    const home = read("sites/www/index.html");
    assert.match(home, /rel="canonical" href="https:\/\/life\.ayushrai\.site\/"/);
    assert.match(home, /property="og:image" content="https:\/\/life\.ayushrai\.site\/assets\//);
    assert.match(home, /property="og:type" content="profile"/);
    assert.match(home, /<html lang="en">/);
    assert.match(home, /type="text\/markdown"/);
    assert.match(home, /toolname="ask_ayush_rai"/);
    assert.ok(!home.includes("FAQPage"), "FAQPage JSON-LD removed (not visible on page)");
    assert.match(home, /"@type": "Person"/);
    assert.match(home, /"@type": "WebSite"/);
    assert.match(read("scripts/site-chrome.js"), /loadWebmcp|webmcp\.js/);
    assert.match(read("scripts/webmcp.js"), /document\.modelContext/);
    assert.match(read("scripts/webmcp.js"), /navigator\.modelContext/);
    assert.match(read("scripts/webmcp.js"), /registerTool/);
    assert.match(home, /src="\/scripts\/webmcp\.js"/);
    assert.match(home, /life\.ayushrai\.site personal website|Life and Work Blog Website/);
    assert.match(home, /href="\/developers\/"/);
    assert.match(home, /href="\/sites\/search"/);
    assert.match(read("sites/developers/index.html"), /href="\/openapi\.json"/);
    assert.match(read("sites/developers/index.html"), /href="\/auth"/);
    assert.match(read("sites/developers/index.html"), /href="\/pricing"/);
    assert.match(read("sites/developers/index.html"), /smithery\.ai\/servers\/ayushrai0211\/life-ayushrai/);
  });

  check("trust pages are long enough", () => {
    for (const rel of ["sites/about/index.html", "sites/privacy/index.html", "sites/contact/index.html"]) {
      const text = read(rel).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      assert.ok(text.length >= 500, `${rel} has ${text.length} characters`);
    }
    for (const rel of ["sites/about/index.md", "sites/privacy/index.md", "discovery/pricing.md"]) {
      const text = read(rel).trim();
      assert.ok(text.length >= 500, `${rel} has ${text.length} characters`);
      assert.match(text, /^# /m);
    }
  });

  check("agent mode document is machine-readable", () => {
    const mode = json("agent/mode.json");
    assert.equal(mode.mode, "agent");
    assert.equal(mode.agent, true);
    assert.ok(mode.api && mode.api.ask && mode.api.jobs);
    assert.ok(mode.mcp && mode.mcp.product);
    assert.ok(mode.skills && mode.skills.install.includes("ayushrai-hub/LifeOS"));
    assert.ok(mode.endpoints.ask && mode.endpoints.jobs && mode.endpoints.openapi);
    assert.ok(mode.authentication.auth_guide);
    assert.ok(mode.sdk && mode.sdk.npm_package === "life-ayushrai");
    assert.ok(mode.sdk.cli === "life-ayushrai");
    assert.ok(mode.developer_portal.includes("/developers"));
    assert.ok(Array.isArray(mode.capabilities) && mode.capabilities.length >= 6);
    const blob = JSON.stringify(mode).toLowerCase();
    for (const signal of ["llms.txt", "openapi", "mcp", "api", "endpoint", "agent", "sandbox", "sdk", "skill", "authentication", "developers"]) {
      assert.ok(blob.includes(signal), `missing agent-mode signal: ${signal}`);
    }
  });

  check("Python SDK package metadata", () => {
    const text = read("packages/life_ayushrai/pyproject.toml");
    assert.match(text, /name = "life-ayushrai"/);
    assert.match(text, /Homepage = "https:\/\/life\.ayushrai\.site\/"/);
    assert.match(text, /life-ayushrai = "life_ayushrai\.cli:main"/);
  });

  check("SDK package metadata", () => {
    const pkg = json("packages/life-ayushrai/package.json");
    assert.equal(pkg.name, "life-ayushrai");
    assert.equal(pkg.homepage, "https://life.ayushrai.site/");
    assert.match(pkg.repository.url, /LifeOS/);
    assert.ok(pkg.bin["life-ayushrai"]);
  });

  const ask = require("../api/ask");
  const guard = require("../api/guard");
  const agent = require("../api/agent");
  const sandbox = require("../api/sandbox");
  const notFound = require("../api/not-found");

  const askGet = await invoke(ask, { url: "/api/ask?query=Ayush", query: { query: "Ayush" } });
  check("NLWeb ask JSON", () => {
    assert.equal(askGet.statusCode, 200);
    const payload = JSON.parse(askGet.body);
    assert.equal(payload._meta.response_type, "item_list");
    assert.ok(payload._meta.version);
    assert.ok(payload.results.length);
  });

  const askStream = await invoke(ask, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: "projects", prefer: { streaming: true } }),
  });
  check("NLWeb ask stream", () => {
    assert.equal(askStream.statusCode, 200);
    assert.match(askStream.headers["content-type"], /text\/event-stream/);
    assert.match(askStream.body, /event: start/);
    assert.match(askStream.body, /event: result/);
    assert.match(askStream.body, /event: complete/);
  });

  const denied = await invoke(guard, { url: "/api/v1" });
  check("API 401 challenge", () => {
    assert.equal(denied.statusCode, 401);
    assert.match(denied.headers["www-authenticate"], /resource_metadata="https:\/\/life\.ayushrai\.site\/\.well-known\/oauth-protected-resource"/);
    assert.ok(denied.headers["ratelimit-limit"] || denied.headers["RateLimit-Limit"]);
  });

  const allowed = await invoke(guard, {
    url: "/api/v1",
    headers: { authorization: "Bearer public-read" },
  });
  check("public-read bearer", () => {
    assert.equal(allowed.statusCode, 200);
    const payload = JSON.parse(allowed.body);
    assert.ok(payload.pagination);
    assert.ok(Array.isArray(payload.pages));
  });

  const batch = require("../api/batch");
  const batchRes = await invoke(batch, {
    method: "POST",
    url: "/api/batch",
    headers: { "content-type": "application/json", "idempotency-key": "test-1" },
    body: JSON.stringify({ queries: ["Ayush", "projects"] }),
  });
  check("batch endpoint", () => {
    assert.equal(batchRes.statusCode, 200);
    assert.equal(batchRes.headers["idempotency-key"], "test-1");
    assert.equal(JSON.parse(batchRes.body).count, 2);
  });

  const jobs = require("../api/jobs");
  const jobCreate = await invoke(jobs, {
    method: "POST",
    url: "/api/jobs",
    headers: { "content-type": "application/json", "idempotency-key": "job-1" },
    body: JSON.stringify({ queries: ["Ayush", "projects"] }),
  });
  check("async job accept", () => {
    assert.equal(jobCreate.statusCode, 202);
    assert.ok(jobCreate.headers.location);
    const payload = JSON.parse(jobCreate.body);
    assert.equal(payload.status, "pending");
    assert.ok(payload.poll || payload.status_url);
    assert.ok(payload.job_id);
    assert.match(payload.poll, /\/api\/v1\/jobs\//);
  });
  const accepted = JSON.parse(jobCreate.body);
  const jobGet = await invoke(jobs, {
    method: "GET",
    url: `/api/jobs?id=${encodeURIComponent(accepted.job_id)}`,
    query: { id: accepted.job_id },
  });
  check("async job poll", () => {
    assert.equal(jobGet.statusCode, 200);
    const payload = JSON.parse(jobGet.body);
    assert.equal(payload.status, "completed");
    assert.equal(payload.count, 2);
    assert.ok(payload.results[0].answer || payload.results[0].error);
  });
  const jobBad = await invoke(jobs, {
    method: "GET",
    url: "/api/jobs?id=not-a-job",
    query: { id: "not-a-job" },
  });
  check("async job unknown id", () => {
    assert.equal(jobBad.statusCode, 404);
    assert.equal(JSON.parse(jobBad.body).error.code, "job_not_found");
  });

  const preflight = await invoke(agent, { method: "OPTIONS", url: "/api/agent?op=identity", query: { op: "identity" } });
  check("agent identity OPTIONS", () => {
    assert.equal(preflight.statusCode, 204);
  });

  const anon = await invoke(agent, {
    method: "POST",
    url: "/api/agent?op=identity",
    query: { op: "identity" },
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "anonymous" }),
  });
  check("anonymous register", () => {
    assert.equal(anon.statusCode, 200);
    assert.match(anon.body, /anonymous/);
  });

  const box = await invoke(sandbox, { url: "/api/sandbox" });
  check("sandbox", () => {
    assert.equal(box.statusCode, 200);
    assert.equal(box.headers["x-sandbox"], "true");
    const payload = JSON.parse(box.body);
    assert.equal(payload.sandbox, true);
    assert.equal(payload.pricing.free_tier, true);
    assert.equal(payload.auth.self_serve, true);
    assert.match(payload.auth.register, /\/oauth\/register$/);
  });

  const missing = await invoke(notFound, {
    url: "/api/not-found?path=__missing",
    query: { path: "__missing" },
    headers: { accept: "text/markdown" },
  });
  check("markdown 404", () => {
    assert.equal(missing.statusCode, 404);
    assert.match(missing.headers["content-type"], /text\/markdown/);
    assert.match(missing.body, /^# Not found/);
    assert.ok(missing.body.length > 20);
    assert.match(missing.body, /llms\.txt/);
    assert.match(missing.body, /sitemap\.xml/);
  });

  const missingHtml = await invoke(notFound, {
    url: "/api/not-found?path=__missing_html",
    query: { path: "__missing_html" },
    headers: { accept: "text/html" },
  });
  check("html 404", () => {
    assert.equal(missingHtml.statusCode, 404);
    assert.match(missingHtml.headers["content-type"], /text\/html/);
    assert.match(missingHtml.body, /WORK IN PROGRESS/);
    assert.match(missingHtml.body, /llms\.txt/);
  });

  const missingApi = await invoke(notFound, {
    url: "/api/not-found?path=api/v1/nonexistent",
    query: { path: "api/v1/nonexistent" },
    headers: { accept: "text/html" },
  });
  check("json 404 on API paths", () => {
    assert.equal(missingApi.statusCode, 404);
    assert.match(missingApi.headers["content-type"], /application\/json/);
    const payload = JSON.parse(missingApi.body);
    assert.equal(payload.error.code, "not_found");
    assert.equal(payload.error.status, 404);
    assert.ok(payload.error.hint, "JSON errors carry a resolution hint");
  });

  const missingProblem = await invoke(notFound, {
    url: "/api/not-found?path=api/v1/nope",
    query: { path: "api/v1/nope" },
    headers: { accept: "application/problem+json" },
  });
  check("problem+json 404 on API paths", () => {
    assert.equal(missingProblem.statusCode, 404);
    assert.match(missingProblem.headers["content-type"], /application\/problem\+json/);
    const payload = JSON.parse(missingProblem.body);
    assert.equal(payload.status, 404);
    assert.equal(payload.code, "not_found");
    assert.ok(payload.hint);
  });

  check("WebMCP registers search and catalog tools", () => {
    const src = read("scripts/webmcp.js");
    for (const name of [
      "ask_ayush_rai",
      "get_public_contact",
      "search_site",
      "list_public_pages",
      "get_developer_docs",
    ]) {
      assert.match(src, new RegExp(`name:\\s*"${name}"`));
    }
    assert.match(src, /document\.modelContext/);
    assert.match(src, /navigator\.modelContext/);
    assert.match(src, /readOnlyHint:\s*true/);
  });

  check("MCP SDK CLI HTML indexes exist", () => {
    for (const rel of ["sites/mcp/index.html", "sites/sdk/index.html", "sites/cli/index.html"]) {
      const html = read(rel);
      assert.match(html, /life\.ayushrai\.site/);
      assert.match(html, /<h1>/);
      assert.match(html, /rel="canonical"/);
    }
    assert.match(read("sites/mcp/index.html"), /MCP servers/);
    assert.match(read("sites/sdk/index.html"), /SDK/);
    assert.match(read("sites/cli/index.html"), /CLI/);
  });

  check("JSON error bodies include resolution hints", () => {
    const { errorBody } = require("../agent/http");
    for (const code of ["not_found", "method_not_allowed", "invalid_batch", "batch_too_large", "job_not_found", "unknown_code"]) {
      const body = errorBody(code, "msg", 400);
      assert.ok(body.error.hint && body.error.hint.length > 10, `${code} missing hint`);
      assert.ok(body.error.docs.startsWith("https://"));
    }
  });

  const mcp = require("../api/mcp");
  const mcpCall = (body) =>
    invoke(mcp, {
      method: "POST",
      url: "/api/mcp?surface=product",
      query: { surface: "product" },
      headers: { "content-type": "application/json" },
      body,
    });
  const mcpParse = await mcpCall("{not json");
  check("MCP parse error is JSON-RPC -32700 with HTTP 400", () => {
    assert.equal(mcpParse.statusCode, 400);
    const payload = JSON.parse(mcpParse.body);
    assert.equal(payload.jsonrpc, "2.0");
    assert.equal(payload.id, null);
    assert.equal(payload.error.code, -32700);
  });
  const mcpInvalid = await mcpCall("{}");
  check("MCP invalid request is JSON-RPC -32600 with HTTP 400", () => {
    assert.equal(mcpInvalid.statusCode, 400);
    assert.equal(JSON.parse(mcpInvalid.body).error.code, -32600);
  });
  const mcpEmptyBatch = await mcpCall("[]");
  check("MCP empty batch is -32600", () => {
    assert.equal(mcpEmptyBatch.statusCode, 400);
    assert.equal(JSON.parse(mcpEmptyBatch.body).error.code, -32600);
  });
  const mcpNotification = await mcpCall(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }));
  check("MCP notification still returns 202 with no body", () => {
    assert.equal(mcpNotification.statusCode, 202);
    assert.equal(mcpNotification.body, "");
  });
  const mcpClientResponse = await mcpCall(JSON.stringify({ jsonrpc: "2.0", id: 7, result: {} }));
  check("MCP client response is accepted with 202", () => {
    assert.equal(mcpClientResponse.statusCode, 202);
  });
  const mcpList = await mcpCall(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }));
  check("MCP tools/list unchanged", () => {
    assert.equal(mcpList.statusCode, 200);
    assert.ok(JSON.parse(mcpList.body).result.tools.length >= 4);
  });
  const mcpUnknown = await mcpCall(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "nope" }));
  check("MCP unknown method is -32601 with HTTP 200", () => {
    assert.equal(mcpUnknown.statusCode, 200);
    assert.equal(JSON.parse(mcpUnknown.body).error.code, -32601);
  });

  const registerCall = (body, method = "POST") =>
    invoke(agent, {
      method,
      url: "/api/agent?op=register",
      query: { op: "register" },
      headers: { "content-type": "application/json" },
      body,
    });
  const registered = await registerCall(JSON.stringify({ client_name: "check-agent", grant_types: ["public"] }));
  check("RFC 7591 registration returns 201 public client", () => {
    assert.equal(registered.statusCode, 201);
    assert.equal(registered.headers["cache-control"], "no-store");
    const payload = JSON.parse(registered.body);
    assert.match(payload.client_id, /^public-[0-9a-f-]{36}$/);
    assert.equal(typeof payload.client_id_issued_at, "number");
    assert.equal(payload.token_endpoint_auth_method, "none");
    assert.deepEqual(payload.grant_types, ["public"]);
    assert.equal(payload.client_name, "check-agent");
    assert.equal(payload.client_secret, undefined);
  });
  const registerDefaults = await registerCall("{}");
  check("RFC 7591 registration defaults grant_types to public", () => {
    assert.equal(registerDefaults.statusCode, 201);
    assert.deepEqual(JSON.parse(registerDefaults.body).grant_types, ["public"]);
  });
  const registerSecret = await registerCall(JSON.stringify({ token_endpoint_auth_method: "client_secret_basic" }));
  check("RFC 7591 rejects secret-based clients", () => {
    assert.equal(registerSecret.statusCode, 400);
    assert.equal(JSON.parse(registerSecret.body).error, "invalid_client_metadata");
  });
  const registerCode = await registerCall(JSON.stringify({ grant_types: ["authorization_code"] }));
  check("RFC 7591 rejects unsupported grant types", () => {
    assert.equal(registerCode.statusCode, 400);
    assert.equal(JSON.parse(registerCode.body).error, "invalid_client_metadata");
  });
  const registerRedirect = await registerCall(JSON.stringify({ redirect_uris: ["not a url"] }));
  check("RFC 7591 rejects invalid redirect URIs", () => {
    assert.equal(registerRedirect.statusCode, 400);
    assert.equal(JSON.parse(registerRedirect.body).error, "invalid_redirect_uri");
  });
  const registerBadJson = await registerCall("{nope");
  check("RFC 7591 rejects malformed JSON", () => {
    assert.equal(registerBadJson.statusCode, 400);
    assert.equal(JSON.parse(registerBadJson.body).error, "invalid_client_metadata");
  });
  const registerGet = await registerCall("", "GET");
  check("registration endpoint answers GET with 405", () => {
    assert.equal(registerGet.statusCode, 405);
    assert.match(registerGet.headers.allow, /POST/);
  });
  const tokenBadJson = await invoke(agent, {
    method: "POST",
    url: "/api/agent?op=token",
    query: { op: "token" },
    body: "{nope",
  });
  check("token endpoint answers malformed JSON with OAuth invalid_request", () => {
    assert.equal(tokenBadJson.statusCode, 400);
    assert.equal(JSON.parse(tokenBadJson.body).error, "invalid_request");
  });
  const tokenEmpty = await invoke(agent, { method: "POST", url: "/api/agent?op=token", query: { op: "token" } });
  check("token endpoint still issues public-read for an empty body", () => {
    assert.equal(tokenEmpty.statusCode, 200);
    assert.equal(JSON.parse(tokenEmpty.body).access_token, "public-read");
  });

  for (const [name, handler, url] of [
    ["ask", ask, "/api/ask"],
    ["batch", batch, "/api/batch"],
    ["jobs", jobs, "/api/jobs"],
  ]) {
    const bad = await invoke(handler, { method: "POST", url, headers: { "content-type": "application/json" }, body: "{nope" });
    check(`${name} answers malformed JSON with a structured 400`, () => {
      assert.equal(bad.statusCode, 400);
      const payload = JSON.parse(bad.body);
      assert.equal(payload.error.code, "invalid_json");
      assert.ok(payload.error.hint);
    });
  }

  const { readJson, INVALID_JSON } = require("../agent/http");
  const guarded = await readJson({
    get body() {
      throw new Error("Invalid JSON");
    },
  });
  check("readJson returns INVALID_JSON when req.body throws", () => {
    assert.equal(guarded, INVALID_JSON);
  });

  const a2a = require("../api/a2a");
  const a2aBad = await invoke(a2a, { method: "POST", url: "/api/a2a", body: "{nope" });
  check("A2A malformed JSON is JSON-RPC -32700", () => {
    assert.equal(a2aBad.statusCode, 400);
    assert.equal(JSON.parse(a2aBad.body).error.code, -32700);
  });
  const a2aOk = await invoke(a2a, { method: "POST", url: "/api/a2a", body: JSON.stringify({ jsonrpc: "2.0", id: 9 }) });
  check("A2A valid request unchanged", () => {
    assert.equal(a2aOk.statusCode, 200);
    assert.equal(JSON.parse(a2aOk.body).id, 9);
  });

  check("auth metadata, OpenAPI, and llms.txt advertise self-serve registration", () => {
    const as = json(".well-known/oauth-authorization-server");
    assert.equal(as.registration_endpoint, "https://life.ayushrai.site/oauth/register");
    const openapi = json("discovery/openapi.json");
    assert.equal(openapi.paths["/oauth/register"].post.responses["201"] !== undefined, true);
    assert.equal(openapi.info["x-pricing"].free_tier, true);
    assert.ok(openapi.components.schemas.ErrorObject.properties.hint);
    assert.match(openapi.info.title, /life\.ayushrai\.site/);
    const llms = read("llms.txt");
    assert.match(llms, /^# .+\r?\n\r?\n> .+/);
    assert.match(llms, /## Developer resources for life\.ayushrai\.site/);
    assert.match(llms, /oauth\/register/);
  });

  const { aliasRedirect, deprecationHeaders } = await import("../agent/negotiate.mjs");
  check("RFC 9745 deprecation headers on /v1 short aliases", () => {
    const headers = deprecationHeaders("/v1/sandbox");
    assert.match(headers.deprecation, /^@\d+$/, "RFC 9745 Deprecation is an @epoch structured date");
    assert.match(headers.link, /<https:\/\/life\.ayushrai\.site\/developers\/deprecation>; rel="deprecation"/);
    assert.match(headers.link, /<https:\/\/life\.ayushrai\.site\/api\/v1\/sandbox>; rel="successor-version"/);
    assert.match(deprecationHeaders("/v1/jobs/abc/").link, /\/api\/v1\/jobs\/abc>; rel="successor-version"/);
    assert.match(deprecationHeaders("/v1").link, /\/api\/v1>; rel="successor-version"/);
    assert.equal(deprecationHeaders("/api/v1/sandbox"), null, "documented paths are not deprecated");
    assert.equal(deprecationHeaders("/v10"), null);
  });

  check("vercel.json routes", () => {
    const config = json("vercel.json");
    assert.equal(config.services, undefined, "single-project deploy; no Vercel services key");
    const rewrite = (src) => config.rewrites.find((item) => item.source === src);
    assert.equal(rewrite("/oauth/register").destination, "/api/agent?op=register");
    assert.equal(rewrite("/mcp").destination, "/sites/mcp");
    assert.equal(rewrite("/sdk").destination, "/sites/sdk");
    assert.equal(rewrite("/cli").destination, "/sites/cli");
    assert.equal(rewrite("/a2a/").destination, "/api/a2a");
    const markdownMiss = config.rewrites.find(
      (item) => item.source === "/:path(.*)" && Array.isArray(item.has)
    );
    assert.equal(markdownMiss.destination, "/api/not-found?path=:path");
    assert.equal(markdownMiss.has[0].value, "text/markdown");
    assert.equal(rewrite("/api/v1/:path*").destination, "/api/not-found?path=api/v1/:path*");
    const redirect = (src) => config.redirects.find((item) => item.source === src);
    for (const src of ["/developer", "/api-docs", "/docs/api", "/deprecation", "/versioning"]) {
      assert.ok(redirect(src), `missing redirect ${src}`);
    }
    assert.ok(read("sites/developers/deprecation/index.html").includes("Deprecation: @1792195200"));
  });

  check("HTML agent view is generated, current, and link-rich", () => {
    const { execFileSync } = require("child_process");
    execFileSync(process.execPath, [path.join(ROOT, "scripts/build-agent-view.js"), "--check"], { stdio: "pipe" });
    const html = read("agent/mode.html");
    const anchors = html.match(/<a href="[^"]+">/g) || [];
    assert.ok(anchors.length >= 20, `only ${anchors.length} navigation links`);
    assert.match(html, /<nav aria-label="Agent navigation">/);
    for (const href of ["/llms.txt", "/openapi.json", "/auth.md", "/api/v1/sandbox", "/mcp", "/developers"]) {
      assert.ok(html.includes(`href="https://life.ayushrai.site${href}"`), `agent view missing link ${href}`);
    }
    assert.match(html, /<link rel="alternate" type="application\/json"/);
    assert.match(html, /rel="canonical" href="https:\/\/life\.ayushrai\.site\/"/);
    const openapi = json("discovery/openapi.json");
    for (const route of Object.keys(openapi.paths)) {
      assert.ok(html.includes(route.replace(/[{}]/g, (c) => c)), `agent view missing endpoint ${route}`);
    }
    const mode = json("agent/mode.json");
    assert.equal(mode.formats.json, "https://life.ayushrai.site/?mode=agent&format=json");
    assert.equal(mode.authentication.registration_endpoint, "https://life.ayushrai.site/oauth/register");
  });

  check("Go SDK vanity import and MCP registry metadata", () => {
    const config = json("vercel.json");
    const vanity = config.rewrites.find((item) => item.source === "/sdk/go");
    assert.equal(vanity.destination, "/packages/life-go/vanity", "cleanUrls requires extensionless rewrite targets");
    const page = read("packages/life-go/vanity.html");
    assert.match(page, /<meta name="go-import" content="life\.ayushrai\.site\/sdk\/go git https:\/\/github\.com\/ayushrai-hub\/LifeOS packages\/life-go">/);
    assert.match(read("packages/life-go/go.mod"), /^module life\.ayushrai\.site\/sdk\/go$/m);
    assert.match(read(".well-known/mcp-registry-auth"), /^v=MCPv1; k=ed25519; p=[A-Za-z0-9+/]{43}=\n$/);
    for (const surface of ["product", "docs"]) {
      const server = json(`mcp/registry/${surface}.server.json`);
      assert.equal(server.name, `site.ayushrai.life/${surface}`);
      assert.equal(server.remotes[0].url, `https://life.ayushrai.site/mcp/${surface}`);
      assert.equal(server.remotes[0].type, "streamable-http");
    }
  });

  check("alias host redirect rules", () => {
    assert.equal(
      aliasRedirect("https://thelifeofayush.vercel.app/sites/projects?x=1"),
      "https://life.ayushrai.site/sites/projects?x=1"
    );
    assert.equal(aliasRedirect("https://life-os-psi-lyart.vercel.app/"), "https://life.ayushrai.site/");
    assert.equal(aliasRedirect("https://life.ayushrai.site/"), null);
    assert.equal(aliasRedirect("https://life-abc123-ayush-rais-work22.vercel.app/"), null, "previews stay reachable");
    assert.equal(aliasRedirect("http://localhost:3000/"), null);
  });

  if (failed) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
