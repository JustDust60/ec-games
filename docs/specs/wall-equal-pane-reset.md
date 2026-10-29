# Equal-pane wall reset

Tracked as [GitHub #12](https://github.com/JustDust60/ec-games/issues/12). Implemented on `integration/classroom-revision-3`, merged at `d1ab241`; focused browser checks, independent review, and the offline release build passed. Maze/demo discovery remains separate in Round 3 of the question file.

## Problem Statement

After resizing the wall dividers, the teacher cannot return all six panes to equal sizes with one action. “Все 6” clears focus but preserves unequal divider positions.

## Solution

Add one compact “Поровну” button to the main wall view. One click returns to six equally sized panes without changing any game state. This explicitly requested item is independent of the new maze rules and the ambiguous demo-restoration request, which remain in discovery.

## User Stories

1. As a teacher, I want one button to restore six equal panes, so that I can recover the original wall layout quickly.
2. As a teacher, I want the same action to leave an expanded pane, so that all six teams are visible again.
3. As a teacher, I want both divider directions restored, so that uneven rows and columns are reset together.
4. As a teacher, I want current simulations and playback to continue, so that a layout correction does not restart work.
5. As a teacher, I want the current fullscreen state preserved, so that resizing does not interrupt projection.
6. As a viewer, I want a compact control, so that the projection remains uncluttered.

## Implementation Decisions

- Use the existing main wall route and grid/divider controller. Label the button “Поровну”, with the accessible name “Сделать все окна равными”.
- Restore equal thirds and equal halves, including divider-handle positions. Clear shared focus through the existing presentation action; retain the existing focus-only “Все 6” behavior.
- Update the existing grid in place; do not reconstruct runners or change runs, previews, scores, game choice, clocks, or fullscreen.
- Divider dimensions remain local to the current wall browser, as they are today. No API or persistence addition is needed.
- Keep wall controls hidden in demo mode. Dedicated single-team routes retain their existing return-to-wall action; the new control belongs to the main wall.
- This work has no unsettled required design decisions. New maze/mechanics and old-demo interpretation are separate discovery work and are not implemented under this issue.

## Testing Decisions

- Carry forward the user's confirmed real-browser and application HTTP seams. No new test approval is required.
- Observe red before green through one real browser flow: run a team, resize a column and a row, reset, and inspect actual visible pane rectangles. Expand a pane and reset again. Verify six equal visible panes and the original run identity/playback state.
- Check strict TypeScript/production build and focused related browser regressions. No private-variable or fraction-mirroring unit tests.

## Out of Scope

- Maze changes, hazards/help objects, new game parameters, demo restoration, shared/persistent layout storage, or changes to game rules.

## Further Notes

The user's explicit request establishes the reset behavior. Other feedback is being researched and will be grilled in the existing Markdown question file before its own specification is published. Keep user-facing processes under their current ownership; tests use isolated servers and stop afterward.
