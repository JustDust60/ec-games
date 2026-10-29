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
