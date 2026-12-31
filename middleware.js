import { next, rewrite, waitUntil } from "@vercel/functions";
import { classifyClient } from "./agent/client-class.mjs";
import { aliasRedirect, decide, deprecationHeaders, prefersMarkdown } from "./agent/negotiate.mjs";

const LINK = [
  '</sitemap.xml>; rel="sitemap"',
  '</index.md>; rel="alternate"; type="text/markdown"',
  '</site.md>; rel="alternate"; type="text/markdown"',
  '</site.json>; rel="describedby"; type="application/json"',
  '</llms.txt>; rel="describedby"',
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</openapi.json>; rel="service-desc"; type="application/openapi+json"',
  '</.well-known/ard.json>; rel="describedby"',
].join(", ");

const ORIGIN = "https://life.ayushrai.site";
const STATIC_FILE = /\.(md|txt|json|xml|css|js|svg|png|jpe?g|webp|gif|ico|woff2?|pdf)$/i;
const KNOWN_SEGMENTS = new Set([
  "sites",
  "about",
  "knowledge",
  "discovery",
  "developers",
  "docs",
  "guides",
  "privacy",
  "reference",
  "sandbox",
  "api",
  "ask",
  "mcp",
  "oauth",
  "agent",
  "a2a",
  "v1",
  "v2",
  "llms",
  "feeds",
  "data",
  "config",
  "assets",
  "styles",
  "scripts",
  "templates",
  "packages",
  "sdk",
  "cli",
  "resume",
  "auth",
  "pricing",
  "skills",
  "articles",
  "other",
  "links",
  "principles",
  "experience",
  "site.md",
  "site.json",
  ".well-known",
]);

export const config = {
  runtime: "nodejs",
  matcher: ["/((?!assets/|styles/|scripts/|_vercel/|llms\\.txt$|robots\\.txt$|sitemap\\.xml$).*)"],
};

function clientHeaders(classified, extraLink) {
  return {
    vary: "Accept, User-Agent",
    link: extraLink || LINK,
    "x-client-class": classified.class,
    "x-client-family": classified.family,
  };
}

function shouldCount(pathname) {
  if (!pathname || pathname === "/api/traffic" || pathname.startsWith("/api/v1/traffic")) return false;
  if (STATIC_FILE.test(pathname) && !/\.(md|txt|json)$/i.test(pathname)) return false;
  if (pathname.startsWith("/_vercel")) return false;
  return true;
}

function recordTraffic(request, classified) {
  if (!shouldCount(new URL(request.url).pathname)) return;
  const path = new URL(request.url).pathname;
  const url = new URL("/api/traffic", request.url);
  waitUntil(
    fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": "life-ayushrai-traffic/1",
        "x-traffic-path": path,
      },
      body: JSON.stringify({
        class: classified.class,
        family: classified.family,
        reasons: classified.reasons,
        path,
      }),
    }).catch(() => {})
  );
}

function handle(request) {
  const canonical = aliasRedirect(request.url);
  if (canonical) return Response.redirect(canonical, 308);

  const url = new URL(request.url);
  const accept = request.headers.get("accept") || "";
  const userAgent = request.headers.get("user-agent") || "";
  const classified = classifyClient({
    accept,
    userAgent,
    mode: url.searchParams.get("mode") || "",
    format: url.searchParams.get("format") || "",
    path: url.pathname,
  });

  const deprecated = deprecationHeaders(url.pathname);
  if (deprecated) {
    recordTraffic(request, classified);
    return next({
      headers: {
        ...deprecated,
        "x-client-class": classified.class,
        "x-client-family": classified.family,
      },
    });
  }

  const barePath = url.pathname.replace(/\/+$/, "") || "/";
  if (barePath === "/sites/www" || barePath === "/sites/www/index.html") {
    const dest = new URL("/", request.url);
    dest.search = url.search;
    return Response.redirect(dest, 308);
  }

  if (url.pathname !== "/" && url.pathname.endsWith("/") && !STATIC_FILE.test(url.pathname)) {
    const dest = new URL(request.url);
    dest.pathname = url.pathname.replace(/\/+$/, "") || "/";
    return rewrite(dest);
  }

  const decision = decide({
    pathname: url.pathname,
    accept,
    userAgent,
    mode: url.searchParams.get("mode") || "",
    format: url.searchParams.get("format") || "",
  });
  const action = decision.action;

  if (action === "agent-view") {
    recordTraffic(request, classified);
    return rewrite(new URL("/agent/mode", request.url), {
      headers: clientHeaders(classified, `${LINK}, </agent/mode.json>; rel="alternate"; type="application/json"`),
    });
  }

  if (action === "json") {
    recordTraffic(request, classified);
    return rewrite(new URL("/agent/mode.json", request.url), { headers: clientHeaders(classified) });
  }

  if (action === "markdown") {
    recordTraffic(request, classified);
    const dest = decision.destination || "/sites/www/index.md";
    return rewrite(new URL(dest, request.url), { headers: clientHeaders(classified) });
  }

  if (action === "home") {
    recordTraffic(request, classified);
    return rewrite(new URL("/sites/www", request.url), { headers: clientHeaders(classified) });
  }

  // /mcp is the HTML index. Accept: application/json (without text/html) or ?format=json → plugin map.
  if (barePath === "/mcp") {
    const header = accept.toLowerCase();
    const wantsJson =
      url.searchParams.get("format") === "json" ||
      (/application\/(json|mcp\+json)/.test(header) && !/text\/html/.test(header));
    if (wantsJson) {
      recordTraffic(request, classified);
      return rewrite(new URL("/mcp.json", request.url), {
        headers: clientHeaders(classified, '</mcp.json>; rel="alternate"; type="application/json"'),
      });
    }
  }

  const segment = url.pathname.split("/").filter(Boolean)[0] || "";
  const known = KNOWN_SEGMENTS.has(segment.toLowerCase()) || STATIC_FILE.test(url.pathname);
  if (!known && prefersMarkdown(accept)) {
    recordTraffic(request, classified);
    const missing = url.pathname.endsWith("/") || url.pathname === "/" ? url.pathname : `${url.pathname}/`;
    return new Response(
      `# Not found\n\nThe page \`${missing}\` could not be found on this site.\n\nTry the [homepage](${ORIGIN}/), the [agent index](${ORIGIN}/llms.txt), the [site corpus](${ORIGIN}/site.md), or the [sitemap](${ORIGIN}/sitemap.xml).\n`,
      {
        status: 404,
        headers: {
          "content-type": "text/markdown; charset=utf-8",
          ...clientHeaders(classified),
        },
      }
    );
  }

  recordTraffic(request, classified);
  return next({
    headers: {
      "x-client-class": classified.class,
      "x-client-family": classified.family,
      vary: "Accept, User-Agent",
    },
  });
}

export default function middleware(request) {
  try {
    return handle(request);
  } catch {
    return next();
  }
}
