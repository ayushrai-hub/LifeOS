# Articles

Markdown files in this folder are the source of truth for `/articles` and `/articles/<slug>`.

This site is static (no database). Authoring is file-based:

1. Create a draft: `npm run article:new -- --title "Your title"`
2. Edit the markdown under `knowledge/articles/`
3. Set `status: published` when ready
4. Run `npm run build:articles` (also part of `npm run build:seo` when wired)
5. Commit and push so Vercel deploys the permanent URL

## Front matter

```yaml
---
title: Clear title
slug: url-slug
status: draft | published
description: One or two sentences for indexes and social cards.
date: YYYY-MM-DD
updated: YYYY-MM-DD
categories: [engineering]
tags: [rag, fastapi]
cover: null
related_projects: [adaptive-rag]
related_skills: [Python, RAG]
---
```

Do not invent experience, metrics, or Loom URLs. Link only to pages that exist.

## Loom embeds in body

```markdown
{{loom:285ed7d8d59f4e27af8e116131dad4d5|Optional caption|What you learn}}
```

## Local preview

`npm run local` then open `/articles/` and `/articles/<slug>`.
