/**
 * Shared Loom URL parsing and HTML for portfolio, conferences, articles.
 * Accepts share URL, embed URL, bare id, or { url|id, caption, learn, related }.
 */
function str(v) {
  return typeof v === "string" ? v.trim() : "";
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const ID_RE = /^[a-zA-Z0-9]{16,64}$/;

function parseLoom(value) {
  if (value == null || value === "") return null;
  if (typeof value === "string") {
    const id = extractId(value);
    if (!id) return { error: `invalid Loom URL or id: ${value}` };
    return { id, caption: "", learn: "", related: "", duration: "" };
  }
  if (typeof value === "object") {
    const raw = str(value.url || value.id || value.href);
    if (!raw) return null;
    const id = extractId(raw);
    if (!id) return { error: `invalid Loom URL or id: ${raw}` };
    return {
      id,
      caption: str(value.caption),
      learn: str(value.learn || value.whatYouLearn),
      related: str(value.related),
      duration: str(value.duration),
      title: str(value.title),
    };
  }
  return { error: "loom must be a string URL/id or an object" };
}

function extractId(raw) {
  const s = str(raw);
  if (ID_RE.test(s)) return s;
  const m = s.match(/loom\.com\/(?:share|embed)\/([a-zA-Z0-9]{16,64})/i);
  return m ? m[1] : "";
}

/**
 * Rich figure with caption, learn line, related topic, and Loom share link.
 */
function loomFigureHtml(value, { pending, title, captionFallback } = {}) {
  const loom = parseLoom(value);
  if (!loom) {
    return pending ? `      <p class="muted loom-pending">${escapeHtml(pending)}</p>` : "";
  }
  if (loom.error) {
    return `      <p class="muted loom-pending">${escapeHtml(loom.error)}</p>`;
  }
  const heading = loom.title || title || "Loom walkthrough";
  const caption = loom.caption || captionFallback || heading;
  const share = `https://www.loom.com/share/${loom.id}`;
  const bits = [];
  bits.push(`      <figure class="loom">`);
  bits.push(`        <div class="loom-frame">`);
  bits.push(
    `          <iframe src="https://www.loom.com/embed/${escapeHtml(loom.id)}" title="${escapeHtml(heading)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`
  );
  bits.push(`        </div>`);
  bits.push(`        <figcaption>${escapeHtml(caption)}</figcaption>`);
  bits.push(`        <p class="loom-meta">`);
  if (loom.learn) bits.push(`Why watch: ${escapeHtml(loom.learn)}. `);
  if (loom.related) bits.push(`Related: ${escapeHtml(loom.related)}. `);
  if (loom.duration) bits.push(`Duration: ${escapeHtml(loom.duration)}. `);
  bits.push(`<a href="${escapeHtml(share)}" rel="noopener noreferrer">Watch on Loom</a>`);
  bits.push(`</p>`);
  bits.push(`      </figure>`);
  return bits.join("\n");
}

module.exports = {
  parseLoom,
  extractId,
  loomFigureHtml,
  escapeHtml,
};
