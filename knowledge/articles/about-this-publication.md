---
title: About this publication
slug: about-this-publication
status: published
description: What life.ayushrai.site is for, how pages connect, and how new articles get published without inventing biography.
date: 2026-12-09
updated: 2026-12-09
categories: [meta]
tags: [publication, lifeos]
cover: null
related_projects: []
related_skills: []
---

# About this publication

life.ayushrai.site is Ayush Rai's personal knowledge base and engineering publication. It is generated from the LifeOS repository. Pages are static HTML and markdown. Facts on the site are limited to what the knowledge notes already say.

## What you will find

- **Projects and Learning:** case studies with problem, approach, how the system works, stack, status, and Loom walkthroughs when a recording exists.
- **Skills:** domains tied to public work, plus a relationship map of how those tools connect in practice.
- **Articles:** longer writing on approaches, architecture, experiments, and opinions. Each article gets a permanent URL under `/articles/<slug>`.
- **Learning and reading:** what is in progress, without claiming finished products that are not shipped.
- **Resume and contact:** professional surfaces for hiring and collaboration.

## How articles are published

Articles live as Markdown files under `knowledge/articles/`. The build step writes `/articles` and `/articles/<slug>`. Drafts use `status: draft` and stay off the public index. Publishing means setting `status: published`, rebuilding, and deploying.

There is no public write API and no browser-only editor that pretends to save. Edit the files locally or through the repository, then ship.

## How to scrape this site as an agent

Prefer markdown. Send `Accept: text/markdown` to any page, or open `/site.json` and `/site.md`. Start from `/llms.txt`.

## What this is not

This is not a marketing site and not a claim of production usage beyond what each case study states. Status labels such as `public-code`, `synthetic-demo`, `live`, and `in-progress` mean what the Projects and Learning index says they mean.
