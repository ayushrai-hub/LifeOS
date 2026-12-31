/**
 * Interactive notebook controls for /principles:
 * - Reading progress bar
 * - Live search (/ shortcut, Escape clear)
 * - Category, status, basis, and saved filters
 * - Expand / collapse all
 * - Deep links (#principle-id) auto-open + highlight
 * - Copy link & localStorage bookmarks
 */
(function () {
  "use strict";

  var BOOKMARKS_KEY = "life_principles_bookmarks_v1";

  var state = {
    query: "",
    category: "all",
    status: "all",
    basis: "all",
    savedOnly: false,
    bookmarks: loadBookmarks(),
  };

  function loadBookmarks() {
    try {
      var raw = localStorage.getItem(BOOKMARKS_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveBookmarks() {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(state.bookmarks));
    } catch (e) {}
  }

  function isBookmarked(id) {
    return state.bookmarks.indexOf(id) !== -1;
  }

  function toggleBookmark(id) {
    var idx = state.bookmarks.indexOf(id);
    if (idx === -1) state.bookmarks.push(id);
    else state.bookmarks.splice(idx, 1);
    saveBookmarks();
  }

  function initProgress() {
    var bar = document.getElementById("principles-progress");
    if (!bar) return;
    function update() {
      var doc = document.documentElement;
      var scrollTop = doc.scrollTop || document.body.scrollTop;
      var max = doc.scrollHeight - doc.clientHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (scrollTop / max) * 100)) : 0;
      bar.style.width = pct.toFixed(1) + "%";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  function start() {
    initProgress();

    var searchInput = document.getElementById("principles-search");
    var categorySelect = document.getElementById("principles-category");
    var basisSelect = document.getElementById("principles-basis");
    var statusChips = document.querySelectorAll("[data-status-filter]");
    var savedToggle = document.getElementById("principles-saved-toggle");
    var expandAllBtn = document.getElementById("principles-expand-all");
    var collapseAllBtn = document.getElementById("principles-collapse-all");
    var resetBtn = document.getElementById("principles-reset");
    var countEl = document.getElementById("principles-count");
    var emptyEl = document.getElementById("principles-empty");

    var cards = Array.prototype.slice.call(document.querySelectorAll(".principle-card"));
    var sections = Array.prototype.slice.call(document.querySelectorAll(".principle-category"));

    function updateBookmarkButtons() {
      var btns = document.querySelectorAll("[data-bookmark-id]");
      for (var i = 0; i < btns.length; i++) {
        var id = btns[i].getAttribute("data-bookmark-id");
        var saved = isBookmarked(id);
        btns[i].setAttribute("aria-pressed", saved ? "true" : "false");
        btns[i].textContent = saved ? "Saved" : "Save";
      }
      if (savedToggle) {
        savedToggle.textContent = "Saved (" + state.bookmarks.length + ")";
        savedToggle.setAttribute("aria-pressed", state.savedOnly ? "true" : "false");
      }
    }

    function applyFilters() {
      var q = state.query.trim().toLowerCase();
      var visibleCards = 0;

      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var id = card.id;
        var cat = card.getAttribute("data-category") || "";
        var st = card.getAttribute("data-status") || "";
        var basis = card.getAttribute("data-basis") || "";
        var hay = (card.getAttribute("data-search") || "").toLowerCase();

        var match = true;
        if (state.category !== "all" && cat !== state.category) match = false;
        if (state.status !== "all" && st !== state.status) match = false;
        if (state.basis !== "all" && basis !== state.basis) match = false;
        if (state.savedOnly && !isBookmarked(id)) match = false;
        if (q && hay.indexOf(q) === -1) match = false;

        card.hidden = !match;
        if (match) visibleCards++;
      }

      for (var s = 0; s < sections.length; s++) {
        var sec = sections[s];
        var secCards = sec.querySelectorAll(".principle-card:not([hidden])");
        sec.hidden = secCards.length === 0;
      }

      if (countEl) {
        countEl.textContent = "Showing " + visibleCards + " of " + cards.length + " principles";
      }
      if (emptyEl) {
        emptyEl.hidden = visibleCards > 0;
      }
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.query = searchInput.value;
        applyFilters();
      });
    }

    if (categorySelect) {
      categorySelect.addEventListener("change", function () {
        state.category = categorySelect.value;
        applyFilters();
      });
    }

    if (basisSelect) {
      basisSelect.addEventListener("change", function () {
        state.basis = basisSelect.value;
        applyFilters();
      });
    }

    for (var c = 0; c < statusChips.length; c++) {
      statusChips[c].addEventListener("click", function (e) {
        var chosen = e.currentTarget.getAttribute("data-status-filter");
        state.status = chosen;
        for (var j = 0; j < statusChips.length; j++) {
          var active = statusChips[j].getAttribute("data-status-filter") === chosen;
          statusChips[j].setAttribute("aria-pressed", active ? "true" : "false");
        }
        applyFilters();
      });
    }

    if (savedToggle) {
      savedToggle.addEventListener("click", function () {
        state.savedOnly = !state.savedOnly;
        updateBookmarkButtons();
        applyFilters();
      });
    }

    if (expandAllBtn) {
      expandAllBtn.addEventListener("click", function () {
        var visibleDetails = document.querySelectorAll(".principle-card:not([hidden]) .principle-details");
        for (var i = 0; i < visibleDetails.length; i++) visibleDetails[i].open = true;
      });
    }

    if (collapseAllBtn) {
      collapseAllBtn.addEventListener("click", function () {
        var allDetails = document.querySelectorAll(".principle-details");
        for (var i = 0; i < allDetails.length; i++) allDetails[i].open = false;
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.query = "";
        state.category = "all";
        state.status = "all";
        state.basis = "all";
        state.savedOnly = false;
        if (searchInput) searchInput.value = "";
        if (categorySelect) categorySelect.value = "all";
        if (basisSelect) basisSelect.value = "all";
        for (var j = 0; j < statusChips.length; j++) {
          var isAll = statusChips[j].getAttribute("data-status-filter") === "all";
          statusChips[j].setAttribute("aria-pressed", isAll ? "true" : "false");
        }
        updateBookmarkButtons();
        applyFilters();
      });
    }

    document.addEventListener("click", function (e) {
      var bm = e.target.closest("[data-bookmark-id]");
      if (bm) {
        var id = bm.getAttribute("data-bookmark-id");
        toggleBookmark(id);
        updateBookmarkButtons();
        if (state.savedOnly) applyFilters();
        return;
      }

      var copyBtn = e.target.closest("[data-copy-link]");
      if (copyBtn) {
        var slug = copyBtn.getAttribute("data-copy-link");
        var url = window.location.origin + window.location.pathname + "#" + slug;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            copyBtn.textContent = "Copied";
            setTimeout(function () {
              copyBtn.textContent = "Copy link";
            }, 1500);
          });
        } else {
          window.location.hash = slug;
        }
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && document.activeElement !== searchInput && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")) {
        e.preventDefault();
        if (searchInput) searchInput.focus();
      } else if (e.key === "Escape" && document.activeElement === searchInput) {
        searchInput.value = "";
        state.query = "";
        applyFilters();
        searchInput.blur();
      }
    });

    function openHashTarget() {
      var hash = (window.location.hash || "").replace(/^#/, "");
      if (!hash) return;
      var target = document.getElementById(hash);
      if (!target || !target.classList.contains("principle-card")) return;
      for (var i = 0; i < cards.length; i++) cards[i].classList.remove("is-targeted");
      target.classList.add("is-targeted");
      var details = target.querySelector(".principle-details");
      if (details) details.open = true;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    window.addEventListener("hashchange", openHashTarget);

    updateBookmarkButtons();
    applyFilters();
    openHashTarget();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
