#!/usr/bin/env node
/**
 * Create a draft article markdown file.
 * Usage: npm run article:new -- --title "My title" [--slug my-slug]
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "knowledge", "articles");

function arg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : "";
}

function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const title = arg("--title") || "Untitled article";
const slug = arg("--slug") || slugify(title);
const today = new Date().toISOString().slice(0, 10);
const file = path.join(DIR, `${slug}.md`);

if (fs.existsSync(file)) {
  console.error(`Already exists: ${file}`);
  process.exit(1);
}

fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(
  file,
  `---
title: ${title}
slug: ${slug}
status: draft
description: 
date: ${today}
updated: ${today}
categories: []
tags: []
cover: null
related_projects: []
related_skills: []
---

# ${title}

Write here. Set status to published when ready, then run npm run build:articles.
`
);

console.log(`Created draft ${path.relative(ROOT, file)}`);
console.log(`Edit, set status: published, then: npm run build:articles`);
