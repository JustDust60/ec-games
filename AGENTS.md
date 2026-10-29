# Agent instructions

## Language

- Use English for conversation, code, comments, and technical documentation.
- Use simple Russian for every game-facing screen, control, message, and demo caption. The children are approximately nine years old and Russian is not their first language.

## Project and source materials

Build a lightweight local system for six teams playing Conway's Game of Life and a genetic-algorithm bats game. The teacher operates it; children submit the existing paper forms. The system calculates and displays each run's results automatically. The teacher tracks winners manually; do not build a tournament scoreboard.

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
- Do not begin application implementation while required design decisions are unanswered. Use a Rust runtime with a small TypeScript browser UI; offline Python training/export is allowed.

## Runtime requirements

- Prefer Rust/C and small dependencies for an efficient local runtime on the M1 Pro Mac.
- Bundle runtime assets and any model weights. Simulations, inference, demos, and saved results must not require cloud services or CDNs. Phone transfer is the networking exception; evaluate Tailscale and a local-network fallback.
- Prefer an existing lightweight neural solution when it fits the task. Provide synthetic-data generation for training and scanner validation. Distinguish synthetic results from validation on real photographs.
- Camera recognition must produce an editable preview and require teacher confirmation. Never silently choose a team/attempt or launch a duplicate registered attempt.
- Keep manual and graphical input independent of scanning. Separate simulation calculation from animation. Keep runner recovery and duplicate confirmation protection lightweight; do not add tournament scoring/history management.
- Show six independent team runners together. Phone capture sends an editable preview to the corresponding Mac runner. One explicit Start action confirms and runs that team immediately.
- Keep annotated demos separate from scored attempts. Do not add mandatory teaching questions or written result copying to gameplay.

## Agent skills

### Issue tracker

Issues and specifications are tracked in GitHub Issues for `JustDust60/ec-games`. See `docs/agents/issue-tracker.md`.

### Domain docs

Use a single-context layout: root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
