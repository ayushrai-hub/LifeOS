# IAS-system

Judgment and case-file audit pipeline: OCR, SOP checks, then scoring.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/ias-system

Intro: not published yet.

Walkthrough: not published yet.

## The problem

Manual review of Indian court judgments and police case files is slow. The work needs OCR, structured SOP scoring, and an audit trail.

## What exists

An audit pipeline with OCR, SOP compliance checks, a LangGraph flow, and a FastAPI service. The repository includes bilingual Hindi and English handling.

## Approach and decisions

OCR first, then structured checks, then scoring. Keep an audit trail. This page does not invent production deployment or case-volume metrics.

## How the system works

Documents are OCR'd, checked against SOP steps, and scored. A LangGraph pipeline orders the passes.

## What I did

Pipeline design and public code.

## What I learned

OCR quality bounds everything downstream.

## Stack

- [Python](https://docs.python.org/3/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [LangGraph](https://docs.langchain.com/oss/python/langgraph/overview)

## Links

- [GitHub](https://github.com/ayushrai-hub/IAS-system)
