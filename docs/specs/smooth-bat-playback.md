# Smooth, readable bats playback

Status: published as GitHub issue #31; authorized by the user's post-handoff trial feedback on 2026-10-31. This is a playback correction within the accepted classroom scope; scanner trials continue independently.

## Problem Statement

The bat calculations finish quickly, but the projected bats rush through their flights. Children need time to follow movement through the maze. Fast preparation is useful; rushed or visibly stepped flight playback is not.

## Solution

Keep calculation fast and display the actual recorded flights at a readable default pace with continuous movement between recorded positions. Keep preparation/calculation fast and preserve the existing speed controls and explicit jump to results. Prepare and review a separate package so the teacher can continue testing blanks in the current session.

## User Stories

1. As a child, I want to follow each flying bat through the maze, so that I can see its choices and mistakes.
2. As a child, I want smooth motion between recorded positions, so that bats do not jump around the display.
3. As a teacher, I want fast calculation kept separate from readable playback, so that the lesson starts promptly.
4. As a teacher, I want existing playback speed, pause, reset and result controls to work, so that I can adapt the lesson pace.
5. As a teacher, I want the teacher and wall to show the same flight time, so that explanations stay synchronized.
6. As a teacher, I want actual routes, stops, arrivals, hunger and collisions preserved, so that animation does not invent different behavior or scores.
7. As a teacher, I want the readable demo loop and independent Life behavior preserved, so that a playback fix does not change teaching examples.
8. As a teacher, I want scanning and my current session left usable while a replacement is prepared, so that I can test the printed sheets now.

## Implementation Decisions

- Diagnose the observed symptom with a deterministic public HTTP/real-Chrome feedback loop before selecting the fix. Engineering chooses the smallest measured playback timing/rendering correction; no new product options or paper changes are needed.
- Preserve the selected engine, map generator, fixed starts, qualification pool, neural scanner, actual scores and calculation budgets. Changes to playback scheduling must not change evolution or recorded trajectories.
- Interpolate along the recorded movement segments; preserve grid corners, stationary positions and terminal states. Do not draw a shortcut through walls or smooth away real collisions/stops.
- Give normal 1× flight playback eight seconds per displayed generation, deriving total duration from the actual replay-generation count (currently five, forty seconds total). Existing faster/slower controls remain optional; result overlays follow actual playback completion or explicit jump to results.
- Retain shared server playback clocks, independent runners, manual launch and the current annotated demo pace. Use a new release directory; preserve the existing reviewed package and current user session.

## Testing Decisions

- Reuse the approved public HTTP and real-Chrome boundaries. Reproduce and record a red timing/movement signal before fixing it, then verify the same actual rendering/playback path after the correction.
- Verify normal readable flight duration, sub-step movement, pause/reset/speed/result behavior, truthful terminal poses and teacher-wall synchronization. Use actual native runs/replays, not invented trajectories or tests of private helpers.
- Run relevant existing playback/demo/browser and HTTP regressions. Build the small browser app and any changed native runtime; independently review the delta and package identity. Preserve the engine/pool/model hashes and scanner payloads.
- Stop owned temporary checks. Do not interrupt the user's ongoing blank tests; the replacement becomes available through the normal launcher for the next user-controlled start.

## Out of Scope

Controller or map tuning, new scoring rules, scanner/model changes, reprinting, additional interface controls, persistence, or claiming fresh real-photo/classroom acceptance.

## Further Notes

The user's prior permission to stop the server does not require interrupting the current scanning trial. Build separately and explain when a normal restart is needed. Blank observations remain unverified until the user reports them.
