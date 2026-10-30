# Revision 4 independent fix recheck

Reviewed merged commit `55cf81fe992a199b093fb3e382ca2bc7582863ff`, including fix `03dd2e3`, against pre-fix integration `dbd6b98`. Both original P2 findings are resolved for the teacher interface's coordinated operations. No additional actionable issue was found in this bounded fix review.

## Finding dispositions

1. **In-flight Start versus conflicting settings — resolved.** `web/src/runner.ts:269–271` reserves the team's settings synchronously before any possible preview request. The reservation reaches `startingTeams` immediately (`web/src/main.ts:29–31`) and is released in `finally` (`runner.ts:297–300`). Shared starts, all-map changes, hunger and target are blocked in both controls and action handlers while a relevant Start is pending (`main.ts:83–89`, `:109–110`; `web/src/maps.ts:68–70`). The team's own replacement is also disabled (`runner.ts:258`). The reservation continues through both preview and accepted-launch response, eliminating the confirmed two-request window. Other teams may still replace their own maps and Start.
2. **Per-team map replacement blocking unrelated Starts — resolved.** Map operations publish an explicit team/all/inventory-only scope (`maps.ts:52–66`, `:74`). `main.ts:86–88` blocks Start only for the affected team, all teams for shared changes, or none for inventory-only preparation/cancellation. Poll masking retains only the affected team's unacknowledged assignment (`main.ts:91–99`), allowing other slots to remain current. Map writes themselves remain serialized so their inventory/settings responses cannot interleave.

## Regression evidence reviewed

The focused report `docs/validation/revision4-review-fixes.md` records red-to-green checks and 13/13 focused reactive-bats browser cases passing. The corresponding test code uses delayed **actual successful native responses**, without invented outcomes:

- The corrected replacement test at `web/tests/reactive-bats.spec.ts:113` launches an unaffected team while another team's map response is held and checks the unchanged actual course snapshot.
- The new pending-Start test at `:165` holds both preview and accepted-run responses, checks own/shared guards through both phases, replaces and starts another team, and compares the first run's confirmed course, seeds, hunger and target.
- The inventory test at `:267` starts teams during held preparation and cancellation acknowledgments and checks unchanged assignments.
- The existing delayed shared-start regression remains at `:381`.

The reviewed tests cover both conflict orderings and unaffected-team independence at the approved public HTTP/Chrome boundary. This reviewer did not rerun those 13 cases or duplicate the full browser suite; the coordinator owns the final integrated 48-case run and optimized offline six-run/native-upload rehearsal.

## Scope and checks

The merged diff contains only the three browser modules, the focused browser tests and their validation report. Runtime/controller/physics/generator source, qualified assets and model files have no changes in this fix. `git diff --check dbd6b98..55cf81fe` passed. Existing Life, wall layout, demo and recognition logic is untouched by the fix except for scoped Start/settings coordination in the shared classroom shell.

Security, performance and maintainability remain good on the reviewed diff; correctness approval for these two fixes is no longer blocked. This addendum does not establish final product, performance, physical phone/photo/projector or teacher-trial acceptance. No application source was edited and no reviewer-owned server/browser was launched during this recheck. Concurrent guide-image changes belong to the coordinator's release work.
