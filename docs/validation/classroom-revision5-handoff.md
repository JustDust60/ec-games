# Revision 5 classroom handoff — 2026-10-31

This report records the original immutable `revision5` package. The main launcher now selects the [playback-corrected package](smooth-bat-playback.md), with the same game, certificates and scanner and a new playback-only build identity.

Status: software handoff complete under answered Q46 A; independent final review has no findings. The existing reviewed package is selected and remains byte-identical. This report records software evidence; it does not imply physical phone/projector or teacher acceptance.

## Accepted scope

[Q46 A](../discovery/questions.md#round-8--classroom-guarantee-versus-research-consistency), followed by the explicit instruction to finish, selects the reviewed classroom build. The [published specification amendment](../specs/reliable-bats-defaults.md#classroom-handoff-amendment--2026-10-31) requires at least one complete recipe with actual median ≥30/80 per offered map/audited start triplet. The existing implementation retains its stronger three-recipe qualifier and all initial passing/middle/strong examples.

Strict repeated near-best cross-family ranking is parked research, not a release blocker. Both frozen studies failed that predicate and remain failed. Later B-only development results are consumed development evidence; no new selected source/freeze, independent acceptance or tuning is inferred. The [research archive](revision5-research-archive.md) preserves source/history and report links.

## Selected identity

| Component | Reviewed value |
| --- | --- |
| Package functional source | `11c007344c3efda1a2c393fff1361cdc3bf3db6f` |
| Engine | `db2-reactive-v5-2`; recurrent four-state controller |
| Engine/maps source SHA-256 | `d77410dc1afc48ee973e73990413959ad3c445b10c433c7fb9ea65011f51e000` |
| Qualified-pool SHA-256 | `e6510a112fd9b28b180363381852f381b40a8be900b7874bbac7be85f472b7b0` |
| Scanner model SHA-256 | `f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61` |
| Server executable SHA-256 | `b135551573f0ca8d43a73e750178c5f23b9a0a899fde502dedb0fc3280421969` |
| Scanner executable SHA-256 | `ed1ef601008d736165c31b08af3663db72cb0c77c9d92d459f51ba714be0a8f9` |
| Budgets | 80 bats / 128 generations / 192 decisions / three repeats |
| Scoring | Actual raw median out of 80; initial target 30; manual awards |

The native pool contains twelve distinct maps, four per family, and at least three passing complete recipes on every offered audited start triplet. All six initial maps additionally have passing 30–44, middle 45–64 and strong 65–80 examples on default starts. [Native qualification and eighteen direct benchmark reproductions](revision5-second-freeze-pool.md) and the [three quick teacher examples](../trials/bats-revision5-2.md) bind their values to this exact engine. Guarantees do not extend to arbitrary unchecked starts, hunger/target changes or every child recipe. New generated maps must qualify before assignment; preparation is separate from run latency.

All 22 existing package payload hashes matched its manifest on 2026-10-31; payload bytes total 43,810,250. The package was not rebuilt or modified. All sixteen original installed runtime files also match the saved baseline; the separately maintained model README had an intentional documentation change. Original state files remain untouched.

## Regression and operational evidence

The [integrated checkpoint](revision5-integrated-checkpoint.md), [independent integrated review](revision5-integrated-review.md), [review fixes](revision5-review-fixes.md) and [scanner recheck](revision5-scanner-recheck.md) retain the actual runs and resolved findings:

- 76 optimized native cases passed; two explicit opt-ins were checked separately, plus strict Clippy/format checks.
- 61 real-Chrome cases passed with no skips after fixing test-only shared-state isolation. The original 57-pass/three-failure run remains recorded. No application guard was relaxed.
- All 13 model/data CLI cases passed. Five initially skipped native cases were explicitly enabled and passed.
- Negative staging checks rejected old weights, a mismatched model manifest and an existing destination without overwriting it. Source-free startup served teacher, wall and capture routes and six certified defaults.

These tests apply to the unchanged selected functional source and payload. The final source-restoration checks and independent handoff review are recorded below; the broader suites are not represented as freshly rerun for documentation-only changes.

The earlier [quiet offline rehearsal](revision5-evidence/freeze2/offline-rehearsal.json) completed six concurrent starts in 380–1,211 ms and the development HEIC preview in 1,088 ms, with 93 MB server RSS, readable six-pane canvases and no external application requests/browser errors.

A [final package repetition](revision5-evidence/classroom-handoff-rehearsal.json) on 2026-10-31 reproduced all six actual default medians **80 / 76 / 79 / 78 / 79 / 79**, including exact certificate repeat counts, and the development photo's exact team/cells with zero warnings/unresolved fields/edits. All old run IDs survived the upload; it did not start a replacement. Request-to-completion was **668–1,577 ms**, photo-to-editable-preview **995 ms**, replay **7.3 ms**, server RSS **80 MB**, and animation callback median/p95 **16.7/16.8 ms**. All six wall canvases were 479×449 at a 1440×900 viewport; external application requests and browser errors were zero. An unrelated selection-build link overlapped part of this repetition; it is a contended repeat, not a quiet latency distribution. The server denied external network access; Chrome blocked/logged external application requests. The owned server and Chrome exited afterward. Port 3000 and the user-owned app were untouched.

## Scanner limits and pending human checks

The supplied real HEIC returns team 1 and exactly **C3/C6/D2/E2/E6/F2/F3/F4/F5**, with zero extra cells, warnings or edits and one explicit Start. This is a **development regression**, not untouched real validation: model weights used synthetic training only, but optical rules were tuned using that photo.

Corrected optics and the selected hybrid tied on every whole-sheet validation/holdout row; no measured extra whole-sheet NN benefit is claimed. Synthetic clear-sheet results were 41/44 exact plus three retakes for validation, 19/22 exact plus three retakes for holdout, with no wrongly accepted inputs; all thirty unusable synthetic views requested retakes. See [scanner measurements](revision5-scanner.md). The fixed printed E4 geometry and Life/legacy layouts are integrated. Clear dark filled squares remain primary; uncertain local fields stay unselected/unresolved and require review, and globally poor photos request a retake.

**Still unverified:** fresh physical phone/night/daylight recognition and transfer latency, projector readability, actual teacher run observations and classroom acceptance. Use the [limited-sheet scanner checklist](../trials/scanner-revision5.md) and [bats examples](../trials/bats-revision5-2.md), preserving unused independent sheets. Blank observation fields are not approval. These pending physical outcomes remain separate from completed software tickets.

## Final review and source selection

The separate merger integrated selection `ab2e472` as **`33b2412a67ccc9fee48c1901b5d58c292b5d816d`**. Implementer, merger, coordinator and independent reviewer confirmed exact reviewed `11c0073` functional bytes across Rust source, bundled assets, Cargo files, browser application/public files, scripts/tools and the restored HTTP test file. Engine/pool/model hashes match the table above. Browser test-isolation improvements remain.

The selected-default public regression went red on the experimental checkout (`ready=false`), then the exact restored `revision5_http` suite passed **16 cases**, with its one existing expensive exhaustive audit left as an opt-in. An owned public HTTP smoke reproduced six certificates/bands and an ordinary median-80 run with exact cached repeats; it stopped afterward. No new catalogue or independent matrix was generated.

The [final independent review](classroom-revision5-final-review.md) targets `33b2412` and reports **no findings against the authorized software handoff**. Its separate source-free, GET-only temporary startup smoke passed teacher/wall/capture/team/health routes and certified defaults, created no drafts/runs and stopped afterward. The review independently confirms package identity, exact trial vectors, resolved D1 history, usable guide links and honest physical/research limits. No additional fix implementation was necessary.

Later unselected source remains archived at `revision5/runtime` / `0f336c7`; both frozen failures and all later raw research remain committed. The separate merger rechecked 64 first-freeze and 181 second-freeze historical artifact hashes. Six temporary worktrees were verified clean and fully merged, then removed; all branches and commits remain. The integration branch is `integration/classroom-revision-5`. GitHub software tasks #23–#28 are closed for this explicitly amended/provisional scope; #1/#6 remain open for physical-classroom follow-up.

## Manual launch

Stop any previous server yourself in its terminal, then:

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh
```

Reload teacher, wall and phone tabs. The [full user guide](../user-guide.md) covers routes, six panes/Поровну, scanning/review, bats recipes, Life finite/endless modes and annotated looping demos. [Operations](../operations.md) covers Tailscale and LAN fallback. The main launcher now delegates to the unchanged `.local/releases/revision5/run.sh` package launcher, so this command selects the reviewed binary/interface/model together. A missing package is an explicit error; source builds are deliberately launched with `./target/release/ec-games`. Agents did not launch the user-facing app or change Tailscale configuration.

### Main-launcher follow-up

After the handoff, the user explicitly requested this main-launcher change and authorized stopping their server. No server was listening on port 3000 when checked. Bash syntax checks passed. An owned temporary startup from an unrelated working directory verified argument forwarding, public teacher/wall/capture HTTP 200 responses, the exact selected engine fingerprint and all six certified defaults. It stopped afterward. All 22 package payload hashes still match; this convenience wrapper does not change the selected game/scanner or their certificates. The earlier independent review describes the launchers at its recorded commit; current launch instructions above supersede that old distinction.
