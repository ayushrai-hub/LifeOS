/**
 * Reading progress bar for article pages.
 */
(function () {
  "use strict";
  var bar = document.getElementById("article-progress");
  var main = document.getElementById("content");
  if (!bar || !main || !main.classList.contains("article-page")) return;
  bar.hidden = false;
  function onScroll() {
    var rect = main.getBoundingClientRect();
    var total = main.scrollHeight - window.innerHeight;
    var scrolled = Math.min(Math.max(-rect.top, 0), total);
    var pct = total > 0 ? (scrolled / total) * 100 : 0;
    bar.style.width = pct + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
