# SoPia

Deterministic SOP compliance auditor. Explicitly not a generative system.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/sopia

Intro: not published yet.

Walkthrough: not published yet.

## The problem

Police case documentation for online-fraud FIRs needs compliance checking that does not hallucinate steps.

## What exists

A rule-based scorer for FIR case files against predefined SOP steps, with verbatim extraction, immutable audit logging, a FastAPI backend, and a React frontend.

## Approach and decisions

No generative model in the scoring path. Trace every decision. Sample FIR data ships with the repository.

## How the system works

A case file is scored against SOP steps. Extraction is verbatim. The log is an audit trail, not a chat.

## What I did

Rule engine, API, frontend, and documentation.

## What I learned

Deterministic systems are the right default when the cost of a made-up step is high.

## Stack

- [Python](https://docs.python.org/3/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [React](https://react.dev/)

## Links

- [GitHub](https://github.com/ayushrai-hub/SoPia)
