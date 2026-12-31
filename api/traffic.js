/**
 * Privacy-preserving client-class traffic counters.
 *
 * POST increments agent | human | other (and family) for today.
 * GET returns aggregates. No IP, cookies, or bodies are stored.
 *
 * Durable store: Vercel Blob when BLOB_READ_WRITE_TOKEN is set.
 * Always also emits @vercel/analytics track() when available, and
 * structured console logs for Runtime Logs.
 */
const { track } = require("@vercel/analytics/server");
const { cors, errorBody, rateLimitHeaders } = require("../agent/http");

const ORIGIN = "https://life.ayushrai.site";
const BLOB_PATH = "traffic/summary.json";

/** Process-local fallback when Blob is not configured. */
const memory = {
  totals: { agent: 0, human: 0, other: 0 },
  families: {},
  days: {},
  updated_at: null,
};

function emptySummary() {
  return {
    version: 1,
    origin: ORIGIN,
    privacy: "Counts only. No IP addresses, cookies, or request bodies.",
    totals: { agent: 0, human: 0, other: 0 },
    families: {},
    days: {},
    updated_at: null,
    storage: "memory",
  };
}

async function loadSummary() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return { ...emptySummary(), ...structuredClone(memory), storage: "memory" };
  }
  try {
    const listRes = await fetch(`https://blob.vercel-storage.com?prefix=${encodeURIComponent(BLOB_PATH)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!listRes.ok) return { ...emptySummary(), storage: "blob-unavailable" };
    const listed = await listRes.json();
    const hit = (listed.blobs || []).find((b) => b.pathname === BLOB_PATH || (b.url && b.url.includes(BLOB_PATH)));
    if (!hit || !hit.url) return { ...emptySummary(), storage: "blob" };
    const body = await fetch(hit.url).then((r) => r.json());
    return { ...emptySummary(), ...body, storage: "blob" };
  } catch {
    return { ...emptySummary(), storage: "blob-error" };
  }
}

async function saveSummary(summary) {
  memory.totals = summary.totals;
  memory.families = summary.families;
  memory.days = summary.days;
  memory.updated_at = summary.updated_at;

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return "memory";
  try {
    const res = await fetch(`https://blob.vercel-storage.com/${BLOB_PATH}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "x-vercel-blob-add-random-suffix": "0",
      },
      body: JSON.stringify(summary),
    });
    return res.ok ? "blob" : "blob-write-failed";
  } catch {
    return "blob-write-failed";
  }
}

function bump(summary, clientClass, family, path) {
  const cls = ["agent", "human", "other"].includes(clientClass) ? clientClass : "other";
  const fam = String(family || "unknown").slice(0, 40);
  const day = new Date().toISOString().slice(0, 10);
  summary.totals[cls] = (summary.totals[cls] || 0) + 1;
  summary.families[fam] = (summary.families[fam] || 0) + 1;
  if (!summary.days[day]) summary.days[day] = { agent: 0, human: 0, other: 0 };
  summary.days[day][cls] = (summary.days[day][cls] || 0) + 1;
  // Keep at most 60 day keys.
  const keys = Object.keys(summary.days).sort();
  while (keys.length > 60) {
    delete summary.days[keys.shift()];
  }
  summary.updated_at = new Date().toISOString();
  summary.last_path = String(path || "").slice(0, 200);
  return summary;
}

async function classifyFromRequest(req) {
  const { classifyClient } = await import("../agent/client-class.mjs");
  return classifyClient({
    accept: req.headers.accept || "",
    userAgent: req.headers["user-agent"] || "",
    mode: req.query && req.query.mode,
    format: req.query && req.query.format,
    path: req.url || "",
  });
}

module.exports = async function traffic(req, res) {
  cors(res, "GET, POST, OPTIONS");
  rateLimitHeaders(res);
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    res.status(204).end();
    return;
  }

  if (req.method === "GET" || req.method === "HEAD") {
    const summary = await loadSummary();
    const classified = await classifyFromRequest(req);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("X-Client-Class", classified.class);
    res.setHeader("X-Client-Family", classified.family);
    res.status(200).json({
      ...summary,
      this_request: classified,
      docs: `${ORIGIN}/developers/traffic`,
      note:
        summary.storage === "memory"
          ? "Aggregates are process-local until BLOB_READ_WRITE_TOKEN is set. Every request still emits Vercel Analytics track() and Runtime Logs."
          : "Aggregates stored in Vercel Blob. Analytics track() also records client_class events.",
    });
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    res.status(405).json(errorBody("method_not_allowed", "Use GET or POST.", 405));
    return;
  }

  let body = {};
  try {
    body = typeof req.body === "object" && req.body ? req.body : {};
  } catch {
    body = {};
  }

  const classified = body.class
    ? { class: body.class, family: body.family || "unknown", reasons: body.reasons || [] }
    : await classifyFromRequest(req);

  const summary = await loadSummary();
  bump(summary, classified.class, classified.family, body.path || req.headers["x-traffic-path"] || "");
  const storage = await saveSummary(summary);

  try {
    await track(
      "client_class",
      {
        client_class: classified.class,
        family: classified.family,
      },
      { headers: req.headers }
    );
  } catch {
    // Analytics may be unavailable in local preview.
  }

  console.log(
    JSON.stringify({
      type: "TRAFFIC_EVENT",
      class: classified.class,
      family: classified.family,
      path: String(body.path || "").slice(0, 200),
      at: summary.updated_at,
    })
  );

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Client-Class", classified.class);
  res.setHeader("X-Client-Family", classified.family);
  res.status(202).json({
    ok: true,
    storage,
    counted: { class: classified.class, family: classified.family },
    totals: summary.totals,
  });
};
