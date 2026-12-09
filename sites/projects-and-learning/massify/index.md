# Massify

RevenueOS for The Dream Protocol: ingest companies and contacts, score Ideal Customer Profiles with an explainable rubric, and put a compliance veto in front of outbound. Public code; no hosted URL claimed here.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/massify

Intro: not published yet.

Walkthrough: not published yet.

## The problem

GTM work splits across spreadsheets, enrichment tools, email templates, and analytics. Lists get duplicated, ICP scores are hard to explain, and outbound can ship without a deliverability check.

## What exists

A full-stack RevenueOS for The Dream Protocol. The public repository is Python with a SQLite data engine that is written to be Postgres-portable. It has modular public data-source adapters (16 sources in the registry), Google Sheets, Grok-Sheet, CSV, and native XLSX ingestion with staging review, a configurable 100-point ICP builder, structured company research briefs, a 12-category template library, Agent 7 compliance circuit breakers, idempotent webhook analytics, and a 16-view Linear and Attio-inspired web application.

## Approach and decisions

Keep the data engine deterministic. Ingest through a staging review rather than writing straight into production tables. Score ICP with a configurable rubric. Put a compliance veto in front of send. Ship a local web app, an idempotent CLI pipeline, and a Vercel serverless handler from the same repository.

## How the system works

Locally, python3 -m src.server --port 8765 --init serves Overview, Market Intelligence, ICP Builder, Companies, Contacts, Data Sources, Enrichment, Signals, Campaigns, Templates, Inbox Intelligence, Meetings, Analytics, AI Agents, Integrations, and Settings. python3 -m src.pipeline --run-all runs the CLI and static exports. Tests live under tests/. The module map covers the database schema, source adapters, entity resolution, Sheets ingestion, ICP scoring, research briefs, campaign templates, Agent 7 compliance, reply classification, and conversion analytics. This page does not claim a public hosted URL.

## What I did

Product definition, the data engine, adapters, ingestion, ICP scoring, research and campaign modules, the 16-view web app, the Vercel handler, and the public repository.

## What I learned

A GTM system is useful when ingest, scoring, research, send, and analytics share one record of companies and contacts. A veto gate that can stop a send is more honest than a dashboard that only reports after the fact.

## Current state and next

Keep the public case study aligned with the repository. Add a live URL here only when one exists.

## Stack

- [Python](https://docs.python.org/3/)
- [SQLite](https://sqlite.org/docs.html)
- Postgres-portable schema
- [Vercel](https://vercel.com/docs)
- Google Sheets
- CSV
- XLSX

## Links

- [GitHub](https://github.com/ayushrai-hub/massify)
