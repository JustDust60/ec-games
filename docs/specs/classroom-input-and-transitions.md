# Minimum Life seed and immediate bat-generation switches

Status: published as GitHub issue #32; authorized by the user's latest classroom feedback and explicit all-five-flights clarification. Discovery Round 9 records the agreement. Existing public HTTP/real-Chrome seams remain approved.

## Problem Statement

The twelve-cell Life cap limits play unnecessarily. Bat flights are now smooth, but the teacher wants rapid switches between generations while keeping every full flight.

## Solution

Allow any nonempty scored Life seed within the existing 8×8 paper area. Preserve all five eight-second bat flights and remove avoidable boundary-loading waits using a small measured change.

## User Stories

1. As a child, I want to use more than twelve Life cells, so that I can try richer patterns.
2. As a teacher, I want one live cell to be the minimum, so that empty input remains an obvious error.
3. As a teacher, I want all 64 paper cells usable, so that the editor and scanner follow the same rule.
4. As a teacher, I want finite Life to retain its forty-step scoring and unbounded evolution, so that only the seed-count restriction changes.
5. As a child, I want all five bat flights shown fully and smoothly, so that I can compare generations.
6. As a teacher, I want generation changes to be brief, so that loading does not interrupt playback.
7. As a teacher, I want shared pause/speed/reset/result controls preserved, so that teacher and wall remain synchronized.
8. As a teacher, I want scanning and current sessions untouched while a new package is prepared, so that I can continue my paper trials.

## Implementation Decisions

- Finite Life accepts at least one unique cell inside the existing 8×8 seed area; all 64 are permitted. Reject empty, duplicate and out-of-area seeds. Keep forty-step scoring, unbounded evolution and existing endless-mode bounds.
- Remove the twelve-cell cap consistently from public validation, Start eligibility, preset filtering, counters and current explanatory text. Preserve printed PDFs/geometry; the older printed cap is superseded by this software rule.
- Preserve all five full eight-second bat flights at 1×, the current smooth adjacent-recorded-point interpolation, scores and calculation budgets. No fast early clips, shortened flights or new controls.
- Diagnose actual generation-boundary loading at public seams. If next replays arrive late, use bounded lookahead/ready data so switching is immediate; keep real trajectory/clock/terminal behavior and avoid a burst of unbounded background calculations.
- Preserve the original packages and current user session. Stage a new reviewed package and update the normal launcher only for the next manual start.

## Testing Decisions

- TDD at the approved public HTTP and real-Chrome boundaries: accept 1/13/64 finite cells, reject invalid seeds, verify editor/Start and forty-step results, and keep endless/demo behavior.
- Reproduce boundary request/render timing before fixing it. Test realistic delayed public transport without fabricating simulation data; show all five full flights with the same shared duration and smooth positions. Verify speed/pause/reset/result synchronization and bounded replay loading.
- Run relevant existing regressions and strict builds, separate merge, independent review, one fix implementer for findings and package checks. No engine/model/qualification changes or new calibration are required for this delta.

## Out of Scope

Paper redesign, removing the 8×8 scored seed area, changing forty-step scoring, controller/map tuning, new scoring/history, or claiming fresh physical scanner readiness.

## Further Notes

Apple-assisted capture is researched separately. Its optional input-format support must preserve ordinary camera uploads and teacher confirmation. Current scan failures need actual error/photo evidence before attributing their cause to framing or the model.
