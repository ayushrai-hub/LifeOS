# Canonical resume

`canonical.json` is the single source of truth for:

1. https://life.ayushrai.site/resume (HTML)
2. https://life.ayushrai.site/resume/Ayush_Rai_Resume.pdf
3. Browser print output (same HTML + `styles/resume.css` `@media print`)

## Update

1. Edit `canonical.json` (do not invent metrics or roles).
2. Run `npm run build:resume`.
3. Commit the JSON plus generated `sites/resume/*` files.

`npm run check:resume` fails if generated HTML or markdown is stale.
