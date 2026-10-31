# Explain bat resources and each paper choice in the simple demo

Status: published as GitHub issue #34; authorized by the user's current feedback. Keep the existing simple demonstration map; the user explicitly rejects a more complicated maze. Add resource zones and explanatory text, including echo distance and the meaning of every paper parameter.

## Problem Statement

Children see hunger, food and risky floor zones in the game but the demo does not explain them sufficiently. They need to understand what each of the four paper choices changes.

## Solution

Keep the simple teaching wall layout, add a few food/risky tiles, and extend its annotated Russian explanations. Show actual resource-enabled simulation behavior and actual sensor information; retain the useful original evolution explanation and loop control.

## User Stories

1. As a child, I want the same simple demonstration map, so that I can focus on the rules.
2. As a child, I want hunger explained as a growing meter, so that I know why a bat stops when it fills.
3. As a child, I want food highlighted and explained, so that I know it reduces hunger.
4. As a child, I want risky floor zones highlighted, so that I know crossing them increases hunger faster.
5. As a child, I want echo distance explained, so that I know farther hearing costs more energy.
6. As a child, I want the parents choice explained, so that I know how many strong bats can pass their rules onward.
7. As a child, I want the changes choice explained, so that I know how strongly offspring rules may change.
8. As a child, I want pace explained, so that I know it changes movement/energy rather than only animation speed.
9. As a teacher, I want actual flights and sensor/resource data, so that captions do not invent outcomes.
10. As a teacher, I want the original manual/loop teaching controls preserved and separate from team runs, so that demonstrations remain easy to operate.

## Implementation Decisions

- Preserve the existing teaching map's walls, start, exit, dimensions and simple topology. Add only a few food/risk tiles and enable appropriate actual hunger for the resource explanation. No new labyrinth, routes, blockers or team map changes.
- Preserve the current useful evolution/selection/inheritance explanation. Add short click-through explanations or appropriate existing-stage captions/callouts using simple Russian. Arrows should point to real food/risk tiles; echo visuals must represent actual sensing or be explicitly labeled as an explanatory illustration.
- Explain all four paper choices and their direct effects/costs without promising an always-better setting. Keep displayed numbers consistent with actual metadata. Hunger grows, food reduces it, danger speeds its growth; do not label a decreasing energy bar as hunger.
- Use actual native demo results/trajectories and keep the existing readable eight-second motion loop. Any hunger/resource narrative must correspond to a resource-enabled demo, not the old hunger-off run.
- Preserve team physics, generated maps, qualification pool and scanner artifacts. In particular, do not modify the frozen engine/generator source files merely to decorate a teaching course; add resource configuration only in demo/runtime code so certificates remain valid.
- Keep all main game screens uncluttered. New teaching copy belongs only in the demo. Preserve current user sessions and old packages; include the reviewed delta in a separately staged build for the next manual start.

## Testing Decisions

- TDD at existing public HTTP/real-Chrome seams. Verify simple-map geometry remains unchanged, actual resource/hunger configuration and food/risk effects match captions/data, all four choices have visible understandable explanations, and loop/manual/teacher-wall behavior remains.
- Preserve actual inheritance/default/terminal/sensor guards and Life demos. Check narrow desktop/phone teaching layouts where relevant.
- Run appropriate strict builds and relevant regressions, separate merger and independent review; one fix implementer handles all actionable findings. Confirm engine/pool/model hashes and actual default/teacher score examples remain unchanged.

## Out of Scope

A more complicated demo map, new child parameters, new gameplay physics, fabricated flights/scores, controller retraining, camera/model changes or routine-game instructional clutter.
