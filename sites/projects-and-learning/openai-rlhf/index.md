# OpenAI-RLHF

An archive of coding-evaluation tasks with a task generator, test runner, and validation tooling. It is not an RLHF trainer.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/openai-rlhf

Intro: not published yet.

Walkthrough: not published yet.

## The problem

Coding-evaluation work needs a corpus, a way to generate and validate tasks, and a runner. The repository name includes RLHF; the contents are evaluation and preference-comparison infrastructure, not a training pipeline.

## What exists

Evaluation infrastructure with a task generator, test runner, JSONL exporter, validation tooling, automated test suites, preference comparison tasks, and technical documentation. The knowledge notes record a large evaluation corpus in the repository.

## Approach and decisions

Treat the work as evaluation engineering. Do not describe it as PPO or DPO training. Preference comparison is a task format, not a claim that I trained a reward model here.

## How the system works

Tasks are generated, validated, and exported. A test runner executes them. Preference-comparison items live beside coding-eval items.

## What I did

Corpus tooling, generator, runner, and documentation.

## What I learned

Repository names leak. The page has to say what the code does, not what the folder is called.

## Current state and next

Keep trainer language off this page unless the repository itself documents training.

## Stack

- [Python](https://docs.python.org/3/)

## Links

- [GitHub](https://github.com/ayushrai-hub/OpenAI-RLHF)
