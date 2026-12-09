# Autonomous AI

 Notes on autonomous agentic systems I am building and running. This is current work, not a shipped product. The question is practical: how an agent loops on a task, what a harness must hold steady, and how small language models behave when the loop is real. Related case studies live under Projects and Learning when something becomes public.

## Intro

 A short intro to this work when I have recorded one.

 I have not published an intro video for this work yet.

## What I am doing

 I am working with Grokbot and the Grokbot harness, building harnesses with Hermes Agent, and running OpenClaw. Retrieval is agentic: the systems fetch sources, then work on themselves and on bounded use cases, while I run and study small language models alongside them.

 No public deployment, user counts, or benchmark scores are claimed here. When a system is public, it will get a case study under Projects and Learning.

## For agents

 These notes are public. Agents may read or scrape them. Prefer the markdown twin, then the JSON. Do not invent deployments or scores.

 Markdown: [/sites/autonomous-ai/index.md](/sites/autonomous-ai/index.md). JSON: [/sites/autonomous-ai/index.json](/sites/autonomous-ai/index.json). Site index: [/llms.txt](/llms.txt).

## Tools and resources

 Official sites for the runtimes I am using. Notes are mine; the products are not.

 - [Grok Bot](https://grok.com/) xAI Grok Bot runtime. I use it with a harness rather than as a chat window only.

 - [Hermes Agent](https://hermes-agent.nousresearch.com/) Nous Research agent runtime. I am building harnesses on top of it.

 - [Hermes Agent and Grok Bot](https://hermes-agent.nousresearch.com/compare/grok-bot) Public comparison of the two runtimes I am using together.

 - [OpenClaw](https://openclaw.ai/) Open-source autonomous assistant (also written OpenCLaw). Local and chat-app agent loops.

 - [OpenClaw source](https://github.com/openclaw/openclaw) Repository for the OpenClaw runtime.

 - [Ollama](https://ollama.com/) Local small-model runner. Also used in MailU.

## Related work

 Shipped or public systems that sit next to this, without repeating their case studies.

 - [Adaptive RAG](/sites/projects-and-learning/adaptive-rag) ; Agentic retrieval-augmented generation with LangGraph: query rewriting, relevance grading, web-search fallback, and routing between retrieval, search, and plain reasoning.

 - [MailU](/sites/projects-and-learning/mailu) ; Local email intelligence: Gmail API sync, zero-shot categorization, semantic search, and RAG chat over your own mail on a local model.

 - [RLHF-tasks](/sites/projects-and-learning/rlhf-tasks) ; Coding-agent evaluation toolchain: Harbor and Terminus task systems, Dockerized oracles, and review CLIs.

 - [OpenAI-RLHF](/sites/projects-and-learning/openai-rlhf) ; An archive of coding-evaluation tasks with a task generator, test runner, and validation tooling. It is not an RLHF trainer.

 [Home](/) · [Skills](/sites/skills) · [Projects & Learning](/sites/projects-and-learning) · [AI](/sites/ai)

HTML page: https://life.ayushrai.site/sites/autonomous-ai
Markdown twin: https://life.ayushrai.site/sites/autonomous-ai/index.md
