# amex

Interpretable business analytics: constrained profit-and-loss scoring instead of proxy-target machine learning.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/amex

Intro: not published yet.

Walkthrough: not published yet.

## The problem

A business-analytics challenge required transparent Revenue minus Cost style scoring, not a black-box model with a proxy target.

## What exists

A Python pipeline (`run.py`) that ranks cardmembers by estimated issuer profitability with an interpretable P&L equation. Competition placement is not published here.

## Approach and decisions

Write the score as an equation a reviewer can read. Skip black-box ranking when the brief forbids it.

## How the system works

A batch pipeline computes an interpretable score and writes a submission. An optional flag skips EDA.

## What I did

Scoring design and the public pipeline.

## What I learned

When the constraint is interpretability, the model is the equation.

## Stack

- [Python](https://docs.python.org/3/)

## Links

- [GitHub](https://github.com/ayushrai-hub/amex)
