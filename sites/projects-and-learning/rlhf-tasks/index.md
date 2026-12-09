# RLHF-tasks

Coding-agent evaluation toolchain: Harbor and Terminus task systems, Dockerized oracles, and review CLIs.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/rlhf-tasks

Intro: not published yet.

Walkthrough: not published yet.

## The problem

Agent benchmark tasks need consistent structure, checks, and review automation. Ad hoc task folders do not survive a second author.

## What exists

A working library and CLI toolchain for Project Terminus Edition 2: Docker-based coding-agent benchmark tasks with validation, oracle, and agent runs. Harbor job logs and a reviewer workflow are part of the repository.

## Approach and decisions

Author, validate, review, and package Harbor and Terminus engineering tasks. Keep measured pass-rate tables off this page unless I publish them with evidence.

## How the system works

A CLI validates, audits, reviews, runs oracle and agent loops, and packages tasks. Docker holds the task environment.

## What I did

Toolchain, task packaging, and review flow.

## What I learned

Evaluation work is mostly packaging and review, not a leaderboard screenshot.

## Stack

- [Python](https://docs.python.org/3/)
- [Docker](https://docs.docker.com/)
- Harbor
- Terminus

## Links

- [GitHub](https://github.com/ayushrai-hub/RLHF-tasks)
