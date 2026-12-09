# GTM-Strato

Paste a company website and get a draft Ideal Customer Profile you can check. Website facts stay separate from model guesses. This is a research starting point, not finished market research.

Status: Live

HTML page: https://life.ayushrai.site/sites/projects-and-learning/gtm-strato

Intro: not published yet.

Walkthrough: https://www.loom.com/share/285ed7d8d59f4e27af8e116131dad4d5

## The problem

GTM teams need an Ideal Customer Profile quickly. Doing that by hand from a website is slow, and AI tools often mix what the site said with what the model invented.

## What exists

A public ICP Finder prototype. The Vercel app is FastAPI (HTML plus /api/analyze). Locally there is a Streamlit workspace. It reads up to five public pages, drafts three ICP segments with personas and prospecting filters, and scores those segments with a local Python rubric.

## Approach and decisions

Keep website facts, model hypotheses, and scores in separate labels. Scores come from a local rubric, not from another opaque model score. Only public http and https URLs are fetched. robots.txt is respected. Fetched pages are HTML only; JavaScript is not executed. This is a prototype, not verified market research.

## How the system works

You paste a public https URL. The app rejects private and loopback hosts, fetches up to five HTML pages with timeouts and size limits, then calls the NVIDIA Build API to draft a company profile, three ICP segments, personas, and prospecting filters for Apollo, LinkedIn Sales Navigator, and Clay. A local scorer rates evidence, problem fit, triggers, reach, and commercial signals. Local Streamlit runs can save reports in SQLite. Output is a draft to check before changing targeting or spend.

## What I did

Product definition, URL safety, website fetch, NVIDIA drafting path, local scoring, FastAPI deploy on Vercel, Streamlit workspace, and the public repository.

## What I learned

The useful split is facts versus guesses. A score that cannot be explained is not a GTM tool.

## Current state and next

Keep the public page aligned with the repository. Treat every run as a starting point, not as finished research.

## Stack

- [Python](https://docs.python.org/3/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [Streamlit](https://docs.streamlit.io/)
- [SQLite](https://sqlite.org/docs.html)
- NVIDIA Build API

## Links

- [Prototype](https://gtm-icp-finder.vercel.app/)
- [GitHub](https://github.com/ayushrai-hub/GTM-Strato)
