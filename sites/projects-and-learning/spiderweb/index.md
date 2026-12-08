# SpiderWeb

Turn a LinkedIn data-export ZIP into a searchable map of people, companies, roles, and conversations, with counts taken from the export rather than estimated.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/spiderweb

Intro: not published yet.

Walkthrough: not published yet.

## Problem

A LinkedIn profile is a thin slice of a network. The official data export has more, but it arrives as files that are hard to search as people, companies, and conversations.

## What I built

A public repository. You upload the ZIP that LinkedIn emails you. The app normalises files into people, companies, roles, schools, and conversations, resolves duplicates, and builds dashboard, search, filters, company views, and a network graph.

## Approach

Every number is a count over rows from the export. Inferences stay inside a small, labelled set of relationship signals. This is not a scrape of other people's accounts.

## What I did

Import pipeline, entity merge, and the public repository.

## What I plan to improve

Keep the public page aligned with the repository. No hosted URL is claimed here.

## Stack

- data import
- entity resolution
- graph views

## Links

- [GitHub](https://github.com/ayushrai-hub/SpiderWeb)
