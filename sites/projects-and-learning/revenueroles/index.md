# RevenueRoles

Job discovery for technical revenue roles such as GTM engineer, RevOps engineer, and forward deployed engineer, classified by the work a posting describes rather than by its title.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/revenueroles

Intro: not published yet.

Walkthrough: not published yet.

## The problem

Technical revenue roles are mislabeled or late on general job boards. Candidates and hiring teams hunting GTM Engineer, FDE, RevOps, and related titles need a taxonomy built around the work, not the generic sales-ops label.

## What exists

A public monorepo with a web app under apps/web. A dedicated job-board domain is planned; this page does not claim that domain is live.

## Approach and decisions

Start from the posting text rather than from job titles, then group roles by the work they describe. This is a specialized discovery layer, not a general-purpose board. Indexed-role counts and salary figures are not published here.

## How the system works

The repository classifies postings against a technical-revenue taxonomy. Treat the code as the evidence until a public board URL is confirmed.

## What I did

Product definition, taxonomy, and the public web app in the monorepo.

## What I learned

Specialized boards only help if the classification is honest about the work.

## Current state and next

Add a live URL here only when the public board is confirmed open.

## Stack

- [TypeScript](https://www.typescriptlang.org/)
- web app in a monorepo

## Links

- [GitHub](https://github.com/ayushrai-hub/RevenueRoles)
