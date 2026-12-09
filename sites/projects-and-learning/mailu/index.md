# MailU

Local email intelligence: Gmail API sync, zero-shot categorization, semantic search, and RAG chat over your own mail on a local model.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/mailu

Intro: not published yet.

Walkthrough: not published yet.

## The problem

Email search is keyword-bound, and cloud AI over personal mail raises privacy concerns. Intelligence over mail should stay local.

## What exists

Gmail ingestion through OAuth, semantic search, local RAG, analytics, categorization, and report generation. FastAPI, SQLite, ChromaDB, Docker, and Ollama.

## Approach and decisions

Keep the model and the index on the machine that owns the mailbox. Use OAuth for Gmail access. Do not publish unverified mailbox-size claims.

## How the system works

Mail is synced through the Gmail API, stored locally, embedded for semantic search, and queried through RAG on a local model.

## What I did

Ingestion, local RAG path, and the public repository.

## What I learned

Local inference is a product decision, not a demo flourish. Privacy constraints shape the stack.

## Stack

- [Python](https://docs.python.org/3/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [SQLite](https://sqlite.org/docs.html)
- [ChromaDB](https://docs.trychroma.com/)
- [Docker](https://docs.docker.com/)
- [Ollama](https://ollama.com/)

## Links

- [GitHub](https://github.com/ayushrai-hub/MailU)
