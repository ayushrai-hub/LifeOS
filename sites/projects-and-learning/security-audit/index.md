# security-audit

Read-only, cross-platform host audit toolkit with DFIR-style inventory and MITRE-mapped findings.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/security-audit

Intro: not published yet.

Walkthrough: not published yet.

## The problem

Host security inventory often depends on third-party agents. A portable, non-destructive collector is useful when the requirement is evidence, not remediation.

## What exists

A read-only cross-platform toolkit: Python secaudit plus a preserved macOS DFIR shell framework. Findings can carry MITRE ATT&CK mappings and multi-format reports.

## Approach and decisions

Collect only. Do not change the host. Map findings to ATT&CK where the module supports it. Depth of each OS module is not claimed beyond the repository.

## How the system works

Collectors inventory the host and emit findings. The safety model is read-only.

## What I did

Toolkit design and public code.

## What I learned

Read-only is a product requirement, not a footnote.

## Stack

- [Python](https://docs.python.org/3/)
- [Shell](https://www.gnu.org/software/bash/manual/)

## Links

- [GitHub](https://github.com/ayushrai-hub/security-audit)
