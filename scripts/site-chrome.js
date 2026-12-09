/**
 * Site chrome: black/white theme toggle (top right).
 * Injects a fixed control if the page does not already include it.
 *
 * Head FOUC guard (recommended before CSS):
 *   <script>
 *   (function(){try{if(localStorage.getItem("theme")==="dark")document.documentElement.setAttribute("data-theme","dark");}catch(e){}})();
 *   </script>
 *
 * Usage:
 *   <script src="/scripts/site-chrome.js" defer></script>
 */
(function () {
  "use strict";

  var STORAGE_KEY = "theme";

  function getTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
    } catch (e) {
      return document.documentElement.getAttribute("data-theme") === "dark"
        ? "dark"
        : "light";
    }
  }

  function applyTheme(theme) {
    var dark = theme === "dark";
    if (dark) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try {
      localStorage.setItem(STORAGE_KEY, dark ? "dark" : "light");
    } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#111111" : "#ffffff");
    var btn = document.querySelector("[data-theme-toggle]");
    if (btn) {
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute(
        "aria-label",
        dark ? "Switch to light theme" : "Switch to dark theme"
      );
      btn.textContent = dark ? "Light" : "Dark";
    }
  }

  var PUB_LINKS = [
    { href: "/", label: "Ayush Rai", brand: true },
    { href: "/sites/projects-and-learning", label: "Projects" },
    { href: "/sites/skills", label: "Skills" },
    { href: "/articles", label: "Articles" },
    { href: "/sites/learning", label: "Learning" },
    { href: "/about", label: "About" },
    { href: "/resume", label: "Resume" },
    { href: "/sites/contact", label: "Contact" },
  ];

  function ensurePubNav() {
    if (document.querySelector(".pub-nav")) return;
    var nav = document.createElement("nav");
    nav.className = "pub-nav";
    nav.setAttribute("aria-label", "Publication");
    var path = (window.location && window.location.pathname) || "/";
    for (var i = 0; i < PUB_LINKS.length; i++) {
      var item = PUB_LINKS[i];
      var a = document.createElement("a");
      a.href = item.href;
      a.textContent = item.label;
      if (item.brand) a.className = "pub-nav__brand";
      if (
        item.href !== "/" &&
        (path === item.href || path.indexOf(item.href + "/") === 0)
      ) {
        a.setAttribute("aria-current", "page");
      }
      if (item.href === "/" && (path === "/" || path === "")) {
        a.setAttribute("aria-current", "page");
      }
      nav.appendChild(a);
      if (item.brand) {
        var spacer = document.createElement("span");
        spacer.className = "pub-nav__spacer";
        spacer.setAttribute("aria-hidden", "true");
        nav.appendChild(spacer);
      }
    }
    document.body.insertBefore(nav, document.body.firstChild);
  }

  function ensureChrome() {
    var existing = document.querySelector(".site-chrome");
    if (existing) {
      var clocks = existing.querySelectorAll(
        "[data-live-clock], .site-chrome__clock, #live-clock"
      );
      for (var i = 0; i < clocks.length; i++) {
        clocks[i].remove();
      }
      return existing;
    }

    var chrome = document.createElement("div");
    chrome.className = "site-chrome";
    chrome.setAttribute("role", "group");
    chrome.setAttribute("aria-label", "Site controls");

    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "site-chrome__toggle";
    toggle.setAttribute("data-theme-toggle", "");
    toggle.textContent = "Dark";

    chrome.appendChild(toggle);
    document.body.appendChild(chrome);
    return chrome;
  }

  function bindToggle() {
    var btn = document.querySelector("[data-theme-toggle]");
    if (!btn || btn.getAttribute("data-bound") === "1") return;
    btn.setAttribute("data-bound", "1");
    btn.addEventListener("click", function () {
      applyTheme(getTheme() === "dark" ? "light" : "dark");
    });
  }

  function loadWebmcp() {
    if (window.__lifeWebmcp || document.querySelector('script[src*="webmcp.js"]')) return;
    var s = document.createElement("script");
    s.src = "/scripts/webmcp.js?v=20261209a";
    s.defer = true;
    document.head.appendChild(s);
  }

  function loadSiteSearch() {
    if (document.querySelector('script[src*="site-search.js"]')) return;
    var s = document.createElement("script");
    s.src = "/scripts/site-search.js?v=20261209";
    s.defer = true;
    document.head.appendChild(s);
  }

  function start() {
    ensurePubNav();
    ensureChrome();
    applyTheme(getTheme());
    bindToggle();
    loadWebmcp();
    loadSiteSearch();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
