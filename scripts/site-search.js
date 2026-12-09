/**
 * Deterministic site-wide search (no LLM).
 * Loads /sites/search/index.json once, scores locally.
 *
 * UI: opens from [data-site-search-open] or "/" when not typing in a field.
 * Also powers #site-search on /sites/search.
 */
(function () {
  "use strict";

  var INDEX_URL = "/sites/search/index.json";
  var MAX = 8;
  var cache = null;
  var loading = null;

  var STOP = {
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
      .filter(function (t) {
        return t && t.length > 1 && !STOP[t];
      });
  }

  function loadIndex() {
    if (cache) return Promise.resolve(cache);
    if (loading) return loading;
    loading = fetch(INDEX_URL, { credentials: "same-origin" })
      .then(function (r) {
        if (!r.ok) throw new Error("search index unavailable");
        return r.json();
      })
      .then(function (data) {
        cache = data;
        loading = null;
        return data;
      })
      .catch(function (err) {
        loading = null;
        throw err;
      });
    return loading;
  }

  function snippetFor(doc, toks) {
    var hay = (doc.description || "") + " " + (doc.body || "");
    var lower = hay.toLowerCase();
    var idx = -1;
    for (var i = 0; i < toks.length; i++) {
      idx = lower.indexOf(toks[i]);
      if (idx >= 0) break;
    }
    if (idx < 0) return (doc.description || "").slice(0, 140);
    var start = Math.max(0, idx - 40);
    var end = Math.min(hay.length, idx + 100);
    var s = hay.slice(start, end).trim();
    if (start > 0) s = "…" + s;
    if (end < hay.length) s = s + "…";
    return s;
  }

  function scoreDoc(doc, toks, raw, aliases, groups) {
    var score = 0;
    var title = (doc.title || "").toLowerCase();
    var path = (doc.path || "").toLowerCase();
    var text = doc.searchText || "";
    var aliasHit = false;

    if (aliases && aliases[raw] && aliases[raw].replace(/\/+$/, "") === (doc.path || "").replace(/\/+$/, "")) {
      score += 200;
      aliasHit = true;
    }
    if (doc.aliases) {
      for (var a = 0; a < doc.aliases.length; a++) {
        if (raw.indexOf(doc.aliases[a]) >= 0 || doc.aliases[a] === raw) {
          score += 120;
          aliasHit = true;
        }
      }
    }

    var GENERIC = { work: 1, about: 1, projects: 1, contact: 1, skills: 1, search: 1, home: 1, learning: 1 };
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      var titleExact = title === t || title.indexOf(t + ";") === 0;
      if (titleExact) score += GENERIC[t] && toks.length > 1 ? 25 : 100;
      else if (title.indexOf(t) >= 0) score += 55;
      if (path.indexOf(t) >= 0) score += 35;
      if (doc.keywords && doc.keywords.indexOf(t) >= 0) score += 25;
      if ((doc.headings || []).some(function (h) { return h.toLowerCase().indexOf(t) >= 0; })) score += 30;
      if (text.indexOf(t) >= 0) score += 12;
      // partial token (min 3 chars)
      if (t.length >= 3) {
        var parts = text.split(/\s+/);
        for (var p = 0; p < parts.length; p++) {
          if (parts[p].indexOf(t) === 0 && parts[p] !== t) {
            score += 6;
            break;
          }
        }
      }
    }

    if (groups) {
      Object.keys(groups).forEach(function (g) {
        if (raw.indexOf(g) < 0 && toks.indexOf(g) < 0) return;
        var list = groups[g] || [];
        for (var k = 0; k < list.length; k++) {
          if (text.indexOf(list[k]) >= 0) score += 18;
        }
        if (doc.type === "project") score += 20;
      });
    }

    if (doc.type === "project") score += 4;
    if (aliasHit && toks.length === 0) score += 50;
    return score;
  }

  function search(query, index) {
    var raw = normalize(query);
    if (!raw) return { query: "", results: [], suggestions: defaultSuggestions(index) };

    var aliases = index.aliases || {};
    var toks = tokens(raw);
    var aliasHit = null;
    if (aliases[raw]) {
      aliasHit = aliases[raw];
    } else {
      var bestLen = -1;
      Object.keys(aliases).forEach(function (phrase) {
        if (!phrase || phrase.indexOf(" ") < 0) return;
        if (raw.indexOf(phrase) >= 0 && phrase.length > bestLen) {
          bestLen = phrase.length;
          aliasHit = aliases[phrase];
        }
      });
      if (!aliasHit) {
        var tokenHits = toks.filter(function (t) {
          return !!aliases[t];
        });
        if (tokenHits.length === 1) aliasHit = aliases[tokenHits[0]];
      }
    }
    if (aliasHit) {
      var direct = findByPath(index.docs, aliasHit);
      if (direct) {
        return {
          query: raw,
          results: [
            {
              path: direct.path,
              title: direct.title,
              description: direct.description,
              snippet: direct.description || snippetFor(direct, toks.length ? toks : tokens(raw)),
              score: 999,
              type: direct.type || "page",
            },
          ],
          suggestions: [],
        };
      }
    }
    if (!toks.length) {
      // try alias on stripped phrase without stopwords already empty
      return { query: raw, results: [], suggestions: defaultSuggestions(index) };
    }

    var scored = [];
    for (var i = 0; i < index.docs.length; i++) {
      var doc = index.docs[i];
      var s = scoreDoc(doc, toks, raw, aliases, index.keyword_groups || {});
      if (s > 0) {
        scored.push({
          path: doc.path,
          title: doc.title,
          description: doc.description || "",
          snippet: snippetFor(doc, toks),
          score: s,
          type: doc.type || "page",
        });
      }
    }
    scored.sort(function (a, b) {
      return b.score - a.score || a.title.localeCompare(b.title);
    });
    var results = scored.slice(0, MAX);
    return {
      query: raw,
      results: results,
      suggestions: results.length ? [] : relatedSuggestions(index, toks),
    };
  }

  function findByPath(docs, p) {
    var key = String(p).replace(/\/+$/, "") || "/";
    for (var i = 0; i < docs.length; i++) {
      var d = docs[i].path.replace(/\/+$/, "") || "/";
      if (d === key || docs[i].path === p) return docs[i];
    }
    return null;
  }

  function defaultSuggestions(index) {
    return [
      { path: "/about/story", title: "Story" },
      { path: "/sites/projects-and-learning", title: "Projects & Learning" },
      { path: "/sites/skills", title: "Skills" },
      { path: "/sites/contact", title: "Contact" },
      { path: "/developers/", title: "Developers" },
    ].filter(function (s) {
      return findByPath(index.docs, s.path) || true;
    });
  }

  function relatedSuggestions(index, toks) {
    var out = defaultSuggestions(index);
    if (toks.indexOf("rl") >= 0 || toks.indexOf("rlhf") >= 0) {
      out.unshift({ path: "/sites/projects-and-learning/openai-rlhf", title: "OpenAI-RLHF" });
    }
    if (toks.indexOf("gtm") >= 0) {
      out.unshift({ path: "/sites/projects-and-learning/gtm-strato", title: "GTM-Strato" });
    }
    return out.slice(0, 5);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderResults(target, payload) {
    if (!target) return;
    if (!payload.results.length) {
      var sug = (payload.suggestions || [])
        .map(function (s) {
          return '<li><a href="' + escapeHtml(s.path) + '">' + escapeHtml(s.title) + "</a></li>";
        })
        .join("");
      target.innerHTML =
        '<p class="site-search__empty" role="status">No pages matched <strong>' +
        escapeHtml(payload.query) +
        "</strong>. Try a project name, skill, or topic.</p>" +
        (sug ? '<p class="muted">Related:</p><ul class="site-search__list">' + sug + "</ul>" : "");
      return;
    }
    target.innerHTML =
      '<ul class="site-search__list" role="listbox">' +
      payload.results
        .map(function (r, i) {
          return (
            '<li role="option" id="site-search-opt-' +
            i +
            '"><a href="' +
            escapeHtml(r.path) +
            '"><span class="site-search__title">' +
            escapeHtml(r.title) +
            '</span><span class="site-search__path muted">' +
            escapeHtml(r.path) +
            '</span><span class="site-search__snippet">' +
            escapeHtml(r.snippet) +
            "</span></a></li>"
          );
        })
        .join("") +
      "</ul>";
  }

  function ensurePanel() {
    var existing = document.getElementById("site-search-panel");
    if (existing) return existing;

    var panel = document.createElement("div");
    panel.id = "site-search-panel";
    panel.className = "site-search-panel";
    panel.hidden = true;
    panel.innerHTML =
      '<div class="site-search-panel__dialog" role="dialog" aria-modal="true" aria-label="Search this site">' +
      '<form class="site-search-panel__form" action="/sites/search" method="get" role="search">' +
      '<label class="visually-hidden" for="site-search-panel-input">Search this site</label>' +
      '<input id="site-search-panel-input" name="q" type="search" placeholder="Where is the story page?" autocomplete="off" enterkeyhint="search">' +
      '<button type="submit">Search</button>' +
      '<button type="button" class="site-search-panel__close" data-site-search-close>Close</button>' +
      "</form>" +
      '<div id="site-search-panel-results" class="site-search-panel__results" aria-live="polite"></div>' +
      '<p class="site-search-panel__hint muted">Tip: press <kbd>/</kbd> to search. Exact and partial matches; no AI guessing.</p>' +
      "</div>";
    document.body.appendChild(panel);

    var input = panel.querySelector("#site-search-panel-input");
    var results = panel.querySelector("#site-search-panel-results");
    var timer = null;

    function run() {
      var q = input.value;
      loadIndex()
        .then(function (index) {
          renderResults(results, search(q, index));
        })
        .catch(function () {
          results.innerHTML = '<p class="site-search__empty" role="status">Search index could not be loaded.</p>';
        });
    }

    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(run, 80);
    });
    panel.querySelector("[data-site-search-close]").addEventListener("click", closePanel);
    panel.addEventListener("click", function (e) {
      if (e.target === panel) closePanel();
    });
    return panel;
  }

  function openPanel(seed) {
    var panel = ensurePanel();
    panel.hidden = false;
    document.documentElement.classList.add("site-search-open");
    var input = panel.querySelector("#site-search-panel-input");
    if (seed) input.value = seed;
    input.focus();
    input.dispatchEvent(new Event("input"));
  }

  function closePanel() {
    var panel = document.getElementById("site-search-panel");
    if (!panel) return;
    panel.hidden = true;
    document.documentElement.classList.remove("site-search-open");
  }

  function bindChromeButton(chrome) {
    if (!chrome || chrome.querySelector("[data-site-search-open]")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "site-chrome__search";
    btn.setAttribute("data-site-search-open", "");
    btn.setAttribute("aria-label", "Search this site");
    btn.setAttribute("title", "Search this site (press /)");
    btn.textContent = "Search";
    chrome.insertBefore(btn, chrome.firstChild);
    btn.addEventListener("click", function () {
      openPanel("");
    });
  }

  function bindPageSearch() {
    var form = document.getElementById("site-search-form");
    var input = document.getElementById("site-search-input");
    var results = document.getElementById("site-search-results");
    if (!form || !input || !results) return;

    function run() {
      loadIndex()
        .then(function (index) {
          renderResults(results, search(input.value, index));
        })
        .catch(function () {
          results.innerHTML = '<p class="site-search__empty" role="status">Search index could not be loaded.</p>';
        });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var url = new URL(window.location.href);
      url.searchParams.set("q", input.value);
      history.replaceState(null, "", url);
      run();
    });
    input.addEventListener("input", function () {
      run();
    });
    var params = new URLSearchParams(window.location.search);
    if (params.get("q")) {
      input.value = params.get("q");
    }
    run();
  }

  function start() {
    function tryChrome() {
      var chrome = document.querySelector(".site-chrome");
      if (chrome) bindChromeButton(chrome);
      else setTimeout(tryChrome, 50);
    }
    tryChrome();
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-site-search-open]");
      if (t) {
        e.preventDefault();
        openPanel(t.getAttribute("data-q") || "");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closePanel();
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        var tag = (e.target && e.target.tagName) || "";
        if (tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable)) return;
        e.preventDefault();
        openPanel("");
      }
    });
    bindPageSearch();
  }

  window.LifeSiteSearch = { search: search, loadIndex: loadIndex, open: openPanel };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
