# Repository setup draft

Approved in Q7 and applied to `AGENTS.md` and `docs/agents/`. The active files incorporate the user's round-one corrections: independent starts, a small TypeScript frontend, Mac-side confirmation, and no tournament scoreboard. The text below preserves the reviewed draft; the active files are authoritative.

## Proposed `AGENTS.md`

```markdown
# Agent instructions

## Language

- Use English for conversation, code, comments, and technical documentation.
- Use simple Russian for every game-facing screen, control, message, and demo caption. The children are approximately nine years old and Russian is not their first language.

## Project and source materials

Build a lightweight local system for six teams playing Conway's Game of Life and a genetic-algorithm bats game. The teacher operates it; children submit the existing paper forms. The system calculates and preserves results automatically.

Authoritative local inputs:

- Brief: `/Users/melikhov/Documents/Claude/Projects/Gymnasium/output/pdf/Лаборатория_31-10-2026/Материалы_учителю_локально/Задание_агенту_DB-2.txt`
- Parameters, presets, and form geometry: `/Users/melikhov/Documents/Claude/Projects/Gymnasium/output/pdf/Лаборатория_31-10-2026/Материалы_учителю_локально/Контракт_бланков_DB-2.json`
- Printed forms and player reference: `/Users/melikhov/Documents/Claude/Projects/Gymnasium/output/pdf/Лаборатория_31-10-2026/Печать/`
- Local teacher guide: `/Users/melikhov/Documents/Claude/Projects/Gymnasium/output/pdf/Лаборатория_31-10-2026/Материалы_учителю_локально/03_Учителю_план_и_ответы.pdf`

Do not modify the printed forms or silently change the DB-2 numerical contract. Keep the local-only brief, full JSON, and teacher guide out of public issues and shipped browser assets. Refer to local paths when needed.

## Workflow

- Use `grilling` to settle design decisions. Record questions with options and answers in `docs/discovery/questions.md`; the user prefers answering in Markdown. Never treat a blank answer as approval.
- Research existing solutions and primary documentation before choosing frameworks or models. Findings live in `docs/research/`.
- Once shared understanding and test boundaries are confirmed, use `to-spec` to publish the agreed specification to the configured issue tracker.
- Use `implement-spec` for implementation and `tdd` for behavior tests at agreed public boundaries.
- Do not begin application implementation while required design decisions are unanswered. Language boundaries beyond the Rust/C preference remain subject to the discovery answers.

## Runtime requirements

- Prefer Rust/C and small dependencies for an efficient local runtime on the M1 Pro Mac.
- Bundle runtime assets and any model weights. Simulations, inference, demos, and saved results must not require cloud services or CDNs. Phone transfer is the networking exception; evaluate Tailscale and a local-network fallback.
- Prefer an existing lightweight neural solution when it fits the task. Provide synthetic-data generation for training and scanner validation. Distinguish synthetic results from validation on real photographs.
- Camera recognition must produce an editable preview and require teacher confirmation. Never silently choose a team/attempt or launch a duplicate registered attempt.
- Keep manual and graphical input independent of scanning. Separate simulation calculation from animation and preserve history across restarts and classroom groups.
- Keep annotated demos separate from scored attempts. Do not add mandatory teaching questions or written result copying to gameplay.

## Agent skills

### Issue tracker

Issues and specifications are tracked in GitHub Issues for `JustDust60/ec-games`. See `docs/agents/issue-tracker.md`.

### Domain docs

Use a single-context layout: root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
```

## Proposed `docs/agents/issue-tracker.md`

```markdown
# Issue tracker: GitHub

Issues and specifications for this repo live in GitHub Issues for `JustDust60/ec-games`. Use the `gh` CLI from the clone; use `--repo JustDust60/ec-games` when operating outside it.

## Conventions

- Create an issue: `gh issue create --title "..." --body-file /path/to/body.md`. Put multiline Markdown in a file and preserve actual newlines.
- Read an issue: `gh issue view <number> --json number,title,body,labels,comments`.
- List open issues: `gh issue list --state open --json number,title,body,labels,comments`. Add label filters as appropriate.
- Add a child issue: `gh issue edit <parent> --add-sub-issue <child>`. Where sub-issues are unavailable, put `Part of #<parent>` at the top of the child body and add a task-list link in the parent.
- Comment: `gh issue comment <number> --body-file /path/to/comment.md`.
- Add/remove labels: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`.
- Close resolved work: `gh issue close <number> --comment "..."`.
- Specifications published by `to-spec` use `ready-for-agent`; ensure this label exists before applying it. No general triage-label vocabulary is configured because `triage` is not installed.

## Pull requests as a triage surface

**PRs as a request surface: no.**

GitHub issues and pull requests share a number space. Resolve ambiguous references with `gh pr view <number>` and fall back to `gh issue view <number>`.

## Skill operations

- “Publish to the issue tracker” means create a GitHub issue.
- “Fetch the relevant ticket” means read the issue, its comments, and its relationships.
- Keep the integration branch and ticket references together. When a pull request closes the work, reference the spec and tickets with closing keywords; otherwise close completed issues explicitly after validation.

## Dependencies

Prefer GitHub's native issue dependencies. Add an edge with `gh api --method POST repos/JustDust60/ec-games/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`. Obtain the numeric database ID with `gh api repos/JustDust60/ec-games/issues/<blocker-number> --jq .id`.

Where native dependencies are unavailable, put `Blocked by: #<number>, ...` at the top of the ticket body. A ticket becomes available only when all its blockers are resolved. Claim work with `gh issue edit <number> --add-assignee @me`.

## Local-only source materials

Do not attach or copy the full local-only teacher guide, brief, or JSON contract into public issues. Link to the repository's local source references and summarize only the implementation decisions needed by the ticket.
```

## Proposed `docs/agents/domain.md`

```markdown
# Domain docs

This repository uses one domain context.

## Before exploring

- Read root `GLOSSARY.md` when present.
- Read decisions in `docs/adr/` that affect the area being changed.
- If a root `GLOSSARY-MAP.md` is introduced later, follow it to the relevant context glossaries.

If these files do not exist, proceed silently. Do not suggest creating placeholder glossaries or ADRs. The `domain-modeling` skill creates them when terms or decisions are actually resolved.

## Layout

- `GLOSSARY.md`: shared domain vocabulary.
- `docs/adr/`: architecture and domain decisions, numbered in sequence.

No glossary or ADR is created by this setup alone.

## Vocabulary

Use the glossary's terms in specifications, issue titles, interfaces, and tests. Avoid synonyms that the glossary explicitly rules out. If an essential concept is missing, reconsider the term or record the gap for `domain-modeling`.

## Decision conflicts

When a proposal conflicts with an existing ADR, name the conflict and explain why it needs reconsideration. Do not silently override an accepted decision.
```

No `docs/agents/triage-labels.md` or triage section is proposed because the `triage` skill is not installed. No placeholder glossary or ADR files will be created.
