# MedVoice

A voice-assisted order and billing workflow for pharmaceutical wholesalers, where speech proposes a line and deterministic rules decide identity, tax, and posting.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/medvoice

Intro: not published yet.

Walkthrough: not published yet.

## The problem

Wholesale pharmacy order entry is slow when every line is typed. Speech can propose a line, but identity, tax, and posting cannot be left to an unconstrained model.

## What exists

A public repository. Speech proposes a line; deterministic rules decide identity, tax, and posting. A write-up lives on ayushrai.site.

## Approach and decisions

Keep generative speech at the proposal step. Put identity, tax, and posting behind rules that can be audited.

## How the system works

A spoken line is a proposal. Deterministic checks decide whether it can be posted.

## What I did

Workflow design and public code.

## What I learned

Voice is useful as input. Billing still needs rules.

## Links

- [GitHub](https://github.com/ayushrai-hub/MedVoiceERP)
- [Write-up](https://www.ayushrai.site/work/medvoice)
