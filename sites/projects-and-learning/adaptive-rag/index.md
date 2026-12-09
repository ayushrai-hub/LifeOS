# Adaptive RAG

Agentic retrieval-augmented generation with LangGraph: query rewriting, relevance grading, web-search fallback, and routing between retrieval, search, and plain reasoning.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/adaptive-rag

Intro: not published yet.

Walkthrough: not published yet.

## The problem

Fixed RAG pipelines fail when a query needs indexed documents, general knowledge, or live web search. The system has to choose a path instead of always retrieving.

## What exists

A LangGraph workflow with a FastAPI backend, Qdrant vector search, MongoDB memory, query rewriting, relevance grading, search fallback, and multi-stage routing.

## Approach and decisions

Route among retrieval, web search, and LLM reasoning. Grade relevance before trusting an index hit. Rewrite the query when retrieval is weak. Do not publish unverified latency or accuracy claims from README marketing tone.

## How the system works

A query enters the graph. Routing sends it to index retrieval, web search, or direct reasoning. Retrieved context is graded; weak hits can trigger rewrite or search fallback. Memory lives in MongoDB; vectors live in Qdrant.

## What I did

Architecture, LangGraph workflow, API, and retrieval loop.

## What I learned

Routing is the product. A single retrieve-then-generate path is not enough when query types mix.

## Current state and next

Keep the public page aligned with the repository. Offline evaluation sets are not published here.

## Stack

- [Python](https://docs.python.org/3/)
- [LangGraph](https://docs.langchain.com/oss/python/langgraph/overview)
- [FastAPI](https://fastapi.tiangolo.com/)
- [Qdrant](https://qdrant.tech/documentation/)
- [MongoDB](https://www.mongodb.com/docs/)

## Links

- [GitHub](https://github.com/ayushrai-hub/adaptive-rag)
