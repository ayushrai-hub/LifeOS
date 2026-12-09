#!/usr/bin/env node
/**
 * Build canonical resume page + text PDF from knowledge/career/resume/canonical.json.
 *
 * Writes:
 *   sites/resume/index.html
 *   sites/resume/index.md
 *   sites/resume/Ayush_Rai_Resume.pdf
 *   styles/resume.css is hand-maintained companion stylesheet
 *
 * Flags: --check  exit 1 if HTML/PDF/md are stale (HTML+md byte compare; PDF presence + text probe)
 */
const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

const ROOT = path.resolve(__dirname, "..");
const SRC = "knowledge/career/resume/canonical.json";
const OUT_DIR = "sites/resume";
const CHECK = process.argv.includes("--check");

const ACCENT = "#0b57a4";
const INK = "#111111";
const MUTED = "#444444";

const BOLD_TERMS = [
  "OpenAI-compatible",
  "PostgreSQL/Supabase",
  "Redis/BullMQ",
  "REST APIs",
  "API Integration",
  "Async Processing",
  "Background Workers",
  "Claude Code",
  "LangGraph",
  "LangChain",
  "FastAPI",
  "Fastify",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "PostgreSQL",
  "Supabase",
  "MongoDB",
  "Qdrant",
  "pgvector",
  "Inngest",
  "BullMQ",
  "Docker",
  "Python",
  "Redis",
  "SQL",
  "RAG",
  "LLM",
  "CI/CD",
  "AWS",
  "GitHub",
  "Git",
];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function write(rel, text) {
  const abs = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function boldHtml(text) {
  let out = escapeHtml(text);
  const sorted = [...BOLD_TERMS].sort((a, b) => b.length - a.length);
  for (const term of sorted) {
    const re = new RegExp(`\\b(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "g");
    out = out.replace(re, "<strong>$1</strong>");
  }
  return out;
}

function loadResume() {
  return JSON.parse(read(SRC));
}

function contactLineHtml(contact) {
  const parts = [
    `<a href="mailto:${escapeHtml(contact.email)}">${escapeHtml(contact.email)}</a>`,
    `<a href="${escapeHtml(contact.phone_href)}">${escapeHtml(contact.phone)}</a>`,
  ];
  for (const link of contact.links || []) {
    parts.push(
      `<a href="${escapeHtml(link.href)}" rel="noopener noreferrer">${escapeHtml(link.label)}</a>`
    );
  }
  return parts.join(" <span class=\"resume-sep\" aria-hidden=\"true\">|</span> ");
}

function skillsHtml(skills) {
  return skills
    .map(
      (row) =>
        `      <div class="resume-skill">\n` +
        `        <dt>${escapeHtml(row.domain)}</dt>\n` +
        `        <dd>${escapeHtml(row.items)}</dd>\n` +
        `      </div>`
    )
    .join("\n");
}

function bulletsHtml(bullets) {
  if (!bullets || !bullets.length) return "";
  return (
    `      <ul class="resume-bullets">\n` +
    bullets.map((b) => `        <li>${boldHtml(b)}</li>`).join("\n") +
    `\n      </ul>`
  );
}

function experienceHtml(experience) {
  return experience
    .map((job) => {
      const dates = [job.start, job.end].filter(Boolean).join(" - ");
      if (!job.org) {
        return (
          `    <article class="resume-entry resume-entry--solo">\n` +
          `      <header class="resume-entry__head">\n` +
          `        <h3 class="resume-entry__title">${escapeHtml(job.title)} | <time>${escapeHtml(dates)}</time></h3>\n` +
          `      </header>\n` +
          bulletsHtml(job.bullets) +
          `\n    </article>`
        );
      }
      return (
        `    <article class="resume-entry">\n` +
        `      <header class="resume-entry__head">\n` +
        `        <h3 class="resume-entry__title">${escapeHtml(job.title)}</h3>\n` +
        `        <p class="resume-entry__dates"><time>${escapeHtml(dates)}</time></p>\n` +
        `      </header>\n` +
        `      <p class="resume-org">${escapeHtml(job.org)}</p>\n` +
        bulletsHtml(job.bullets) +
        `\n    </article>`
      );
    })
    .join("\n\n");
}

function projectsHtml(projects) {
  return projects
    .map((p) => {
      const link = p.href
        ? `<a href="${escapeHtml(p.href)}" rel="noopener noreferrer">${escapeHtml(p.link_label || "Link")}</a>`
        : escapeHtml(p.link_label || "");
      const metaRight = [escapeHtml(p.year), link].filter(Boolean).join(" / ");
      return (
        `    <article class="resume-entry">\n` +
        `      <header class="resume-entry__head">\n` +
        `        <h3 class="resume-entry__title">${escapeHtml(p.title)}</h3>\n` +
        `        <p class="resume-entry__dates">${metaRight}</p>\n` +
        `      </header>\n` +
        `      <p class="resume-org">${escapeHtml(p.kind)}</p>\n` +
        bulletsHtml(p.bullets) +
        `\n    </article>`
      );
    })
    .join("\n\n");
}

function educationHtml(education) {
  return education
    .map((ed) => {
      const dates = [ed.start, ed.end].filter(Boolean).join(" – ");
      return (
        `    <article class="resume-entry">\n` +
        `      <header class="resume-entry__head">\n` +
        `        <h3 class="resume-entry__title">${escapeHtml(ed.school)}</h3>\n` +
        `        <p class="resume-entry__dates"><time>${escapeHtml(dates)}</time></p>\n` +
        `      </header>\n` +
        `      <header class="resume-entry__head resume-entry__head--sub">\n` +
        `        <p class="resume-org">${escapeHtml(ed.credential)}</p>\n` +
        `        <p class="resume-entry__dates">GPA: ${escapeHtml(ed.gpa)}</p>\n` +
        `      </header>\n` +
        `    </article>`
      );
    })
    .join("\n\n");
}

function renderHtml(data) {
  const pdfName = data.pdf_filename || "Ayush_Rai_Resume.pdf";
  const seo = data.seo || {};
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(seo.title || "Resume; Ayush Rai")}</title>
  <meta name="description" content="${escapeHtml(seo.description || "")}">
  <meta name="author" content="${escapeHtml(data.profile.name)}">
  <link rel="canonical" href="https://life.ayushrai.site/resume">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <meta property="og:title" content="${escapeHtml(seo.title || "Resume; Ayush Rai")}">
  <meta property="og:description" content="${escapeHtml(seo.description || "")}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://life.ayushrai.site/resume">
  <meta property="og:image" content="https://life.ayushrai.site/assets/images/portraits/ayush-rai--workspace-2024.jpg">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escapeHtml(seo.title || "Resume; Ayush Rai")}">
  <meta name="twitter:description" content="${escapeHtml(seo.description || "")}">
  <meta name="robots" content="index,follow">
  <link rel="stylesheet" href="/styles/site.css?v=20261209r">
  <link rel="stylesheet" href="/styles/resume.css?v=20261209r">
  <script defer src="/_vercel/insights/script.js"></script>
  <script type="application/ld+json">
${JSON.stringify(
  {
    "@context": "https://schema.org",
    "@type": "Person",
    name: data.profile.name,
    url: "https://life.ayushrai.site/",
    email: data.contact.email,
    telephone: data.contact.phone,
    sameAs: (data.contact.links || []).map((l) => l.href),
    jobTitle: "AI Software Engineer",
  },
  null,
  2
)}
  </script>
</head>
<body class="resume-page">
  <a class="skip-link" href="#resume">Skip to resume</a>
  <main class="resume-shell">
    <header class="resume-toolbar no-print">
      <p class="resume-toolbar__brand"><a href="/">life.ayushrai.site</a> · Resume</p>
      <p class="resume-toolbar__actions">
        <a class="resume-btn" href="/resume/${escapeHtml(pdfName)}" download="${escapeHtml(pdfName)}">Download PDF</a>
        <button type="button" class="resume-btn" id="resume-print">Print Resume</button>
      </p>
    </header>

    <article id="resume" class="resume-doc" aria-label="Resume">
      <header class="resume-doc__header">
        <h1 class="resume-name">${escapeHtml(data.profile.name)}</h1>
        <p class="resume-contact">${contactLineHtml(data.contact)}</p>
      </header>

      <section class="resume-section" aria-labelledby="resume-summary">
        <h2 id="resume-summary">Summary</h2>
        <p>${escapeHtml(data.profile.summary)}</p>
      </section>

      <section class="resume-section" aria-labelledby="resume-skills">
        <h2 id="resume-skills">Skills</h2>
        <dl class="resume-skills">
${skillsHtml(data.skills)}
        </dl>
      </section>

      <section class="resume-section" aria-labelledby="resume-experience">
        <h2 id="resume-experience">Experience</h2>
${experienceHtml(data.experience)}
      </section>

      <section class="resume-section" aria-labelledby="resume-projects">
        <h2 id="resume-projects">Projects</h2>
${projectsHtml(data.projects)}
      </section>

      <section class="resume-section" aria-labelledby="resume-education">
        <h2 id="resume-education">Education</h2>
${educationHtml(data.education)}
      </section>
    </article>
  </main>
  <script>
    (function () {
      var btn = document.getElementById("resume-print");
      if (btn) btn.addEventListener("click", function () { window.print(); });
    })();
  </script>
  <script src="/scripts/site-chrome.js" defer></script>
</body>
</html>
`;
}

function renderMarkdown(data) {
  const lines = [];
  lines.push(`# ${data.profile.name}`);
  lines.push("");
  lines.push(
    [
      data.contact.email,
      data.contact.phone,
      ...(data.contact.links || []).map((l) => `[${l.label}](${l.href})`),
    ].join(" · ")
  );
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push(data.profile.summary);
  lines.push("");
  lines.push("## Skills");
  lines.push("");
  for (const row of data.skills) {
    lines.push(`- **${row.domain}:** ${row.items}`);
  }
  lines.push("");
  lines.push("## Experience");
  lines.push("");
  for (const job of data.experience) {
    const dates = [job.start, job.end].filter(Boolean).join(" - ");
    lines.push(`### ${job.title}`);
    if (job.org) lines.push(`${job.org}`);
    lines.push(`${dates}`);
    lines.push("");
    for (const b of job.bullets || []) lines.push(`- ${b}`);
    lines.push("");
  }
  lines.push("## Projects");
  lines.push("");
  for (const p of data.projects) {
    lines.push(`### ${p.title}`);
    lines.push(`${p.kind} · ${p.year}${p.href ? ` · [${p.link_label}](${p.href})` : ""}`);
    lines.push("");
    for (const b of p.bullets || []) lines.push(`- ${b}`);
    lines.push("");
  }
  lines.push("## Education");
  lines.push("");
  for (const ed of data.education) {
    lines.push(`### ${ed.school}`);
    lines.push(`${ed.credential}`);
    lines.push(`${ed.start} – ${ed.end} · GPA: ${ed.gpa}`);
    lines.push("");
  }
  lines.push(`HTML: https://life.ayushrai.site/resume`);
  lines.push(`PDF: https://life.ayushrai.site/resume/${data.pdf_filename}`);
  lines.push("");
  return lines.join("\n");
}

function drawWrapped(doc, text, opts) {
  doc.text(text, opts);
}

function writePdf(data, outAbs) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 32, bottom: 28, left: 40, right: 40 },
      info: {
        Title: `${data.profile.name} Resume`,
        Author: data.profile.name,
        Subject: data.seo?.description || "Resume",
        Creator: "life.ayushrai.site build-resume",
      },
    });
    const stream = fs.createWriteStream(outAbs);
    doc.pipe(stream);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    let pageCount = 1;
    doc.on("pageAdded", () => {
      pageCount += 1;
    });

    function sectionTitle(title) {
      doc.moveDown(0.35);
      doc.fillColor(ACCENT).font("Helvetica-Bold").fontSize(10).text(title, { continued: false });
      const y = doc.y + 0.5;
      doc
        .strokeColor(ACCENT)
        .lineWidth(0.7)
        .moveTo(doc.page.margins.left, y)
        .lineTo(doc.page.margins.left + pageWidth, y)
        .stroke();
      doc.moveDown(0.22);
      doc.fillColor(INK);
    }

    function headRow(left, right, leftOpts = {}) {
      const leftWidth = pageWidth * 0.7;
      const rightWidth = pageWidth * 0.3;
      const startY = doc.y;
      doc.font(leftOpts.bold ? "Helvetica-Bold" : "Helvetica").fontSize(leftOpts.size || 9.5);
      if (leftOpts.color) doc.fillColor(leftOpts.color);
      else doc.fillColor(INK);
      doc.text(left, doc.page.margins.left, startY, {
        width: leftWidth,
        continued: false,
      });
      const leftBottom = doc.y;
      doc.font("Helvetica").fontSize(8.5).fillColor(MUTED);
      doc.text(right, doc.page.margins.left + leftWidth, startY, {
        width: rightWidth,
        align: "right",
        continued: false,
      });
      doc.y = Math.max(leftBottom, doc.y);
      doc.fillColor(INK);
    }

    function bullets(items) {
      doc.font("Helvetica").fontSize(8.4).fillColor(INK);
      for (const item of items || []) {
        doc.text(`•  ${item}`, {
          width: pageWidth,
          align: "left",
          paragraphGap: 1,
          lineGap: 0.6,
        });
      }
    }

    // Name
    doc
      .fillColor(INK)
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(data.profile.name, { align: "center" });
    doc.moveDown(0.12);

    // Contact (single centered line, each item a real link)
    const contactBits = [
      { text: data.contact.email, href: `mailto:${data.contact.email}` },
      { text: data.contact.phone, href: data.contact.phone_href },
      ...(data.contact.links || []).map((l) => ({ text: l.label, href: l.href })),
    ];
    const parts = [];
    contactBits.forEach((b, i) => {
      if (i) parts.push({ text: " | ", href: null });
      parts.push(b);
    });
    doc.font("Helvetica").fontSize(8.5);
    const full = parts.map((p) => p.text).join("");
    const fullWidth = doc.widthOfString(full);
    let x = doc.page.margins.left + (pageWidth - fullWidth) / 2;
    const y = doc.y;
    for (const part of parts) {
      const w = doc.widthOfString(part.text);
      if (part.href) {
        doc.fillColor(ACCENT).text(part.text, x, y, {
          width: w + 0.5,
          underline: true,
          link: part.href,
          lineBreak: false,
        });
      } else {
        doc.fillColor(MUTED).text(part.text, x, y, {
          width: w + 0.5,
          lineBreak: false,
        });
      }
      x += w;
    }
    doc.x = doc.page.margins.left;
    doc.y = y + 11;
    doc.fillColor(INK);

    sectionTitle("Summary");
    doc.font("Helvetica").fontSize(8.6).fillColor(INK);
    drawWrapped(doc, data.profile.summary, { width: pageWidth, align: "left", lineGap: 0.8 });

    sectionTitle("Skills");
    for (const row of data.skills) {
      const label = `${row.domain}: `;
      doc.font("Helvetica-Bold").fontSize(8.3).fillColor(INK).text(label, {
        continued: true,
      });
      doc.font("Helvetica").text(row.items, { width: pageWidth, lineGap: 0.5 });
      doc.moveDown(0.05);
    }

    sectionTitle("Experience");
    for (const job of data.experience) {
      const dates = [job.start, job.end].filter(Boolean).join(" - ");
      if (!job.org) {
        doc
          .font("Helvetica-Bold")
          .fontSize(9.5)
          .fillColor(ACCENT)
          .text(`${job.title} | ${dates}`, { width: pageWidth });
      } else {
        headRow(job.title, dates, { bold: true, size: 9.5, color: INK });
        doc.font("Helvetica-Oblique").fontSize(8.3).fillColor(MUTED).text(job.org);
      }
      doc.moveDown(0.08);
      bullets(job.bullets);
      doc.moveDown(0.12);
    }

    sectionTitle("Projects");
    for (const p of data.projects) {
      const right = p.link_label || "";
      headRow(p.title, `${p.year}${right ? ` / ${right}` : ""}`, { bold: true, size: 9.5 });
      // Make the right-side label clickable by overlaying a link on the entry head area
      if (p.href) {
        doc.link(doc.page.margins.left + pageWidth * 0.72, doc.y - 12, pageWidth * 0.28, 12, p.href);
      }
      doc.font("Helvetica").fontSize(8.2).fillColor(MUTED).text(p.kind);
      doc.moveDown(0.06);
      bullets(p.bullets);
      doc.moveDown(0.12);
    }

    sectionTitle("Education");
    for (const ed of data.education) {
      const dates = [ed.start, ed.end].filter(Boolean).join(" – ");
      headRow(ed.school, dates, { bold: true, size: 9.5 });
      headRow(ed.credential, `GPA: ${ed.gpa}`, { bold: false, size: 8.5 });
    }

    doc.end();
    stream.on("finish", () => {
      if (pageCount > 1) {
        reject(new Error(`Resume PDF spilled to ${pageCount} pages; tighten layout`));
        return;
      }
      resolve();
    });
    stream.on("error", reject);
  });
}

function flatText(data) {
  const chunks = [
    data.profile.name,
    data.profile.summary,
    data.contact.email,
    data.contact.phone,
    ...data.skills.map((s) => `${s.domain} ${s.items}`),
    ...data.experience.flatMap((j) => [j.title, j.org || "", ...(j.bullets || [])]),
    ...data.projects.flatMap((p) => [p.title, ...(p.bullets || [])]),
    ...data.education.flatMap((e) => [e.school, e.credential, e.gpa]),
  ];
  return chunks.join("\n");
}

async function main() {
  const data = loadResume();
  const html = renderHtml(data);
  const md = renderMarkdown(data);
  const htmlRel = `${OUT_DIR}/index.html`;
  const mdRel = `${OUT_DIR}/index.md`;
  const pdfRel = `${OUT_DIR}/${data.pdf_filename || "Ayush_Rai_Resume.pdf"}`;
  const pdfAbs = path.join(ROOT, pdfRel);

  if (CHECK) {
    if (!fs.existsSync(path.join(ROOT, mdRel)) || read(mdRel) !== md) {
      console.error(`${mdRel} is stale. Run: node scripts/build-resume.js`);
      process.exit(1);
    }
    if (!fs.existsSync(path.join(ROOT, htmlRel))) {
      console.error(`Missing ${htmlRel}`);
      process.exit(1);
    }
    // Head meta may be adjusted by scripts/seo/apply-meta.js; compare <main> only.
    const existingMain = (read(htmlRel).match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || "";
    const expectedMain = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || "";
    if (existingMain !== expectedMain) {
      console.error(`${htmlRel} main content is stale. Run: node scripts/build-resume.js`);
      process.exit(1);
    }
    if (!fs.existsSync(pdfAbs)) {
      console.error(`Missing ${pdfRel}`);
      process.exit(1);
    }
    const probe = flatText(data);
    const size = fs.statSync(pdfAbs).size;
    if (size < 2000) {
      console.error(`${pdfRel} looks empty`);
      process.exit(1);
    }
    const must = ["Ayush Rai", "FoCDoT", "SpiderWeb", "RevenueRoles", "Adaptive RAG", "8.47"];
    for (const m of must) {
      if (!probe.includes(m)) {
        console.error(`Source missing expected string: ${m}`);
        process.exit(1);
      }
    }
    console.log(`resume up to date (${pdfRel}, ${size} bytes)`);
    return;
  }

  write(htmlRel, html);
  write(mdRel, md);
  await writePdf(data, pdfAbs);
  console.log(`Wrote ${htmlRel}, ${mdRel}, ${pdfRel}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
