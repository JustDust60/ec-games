# Revision 5 bats teacher trial

Status: these are verified scores for the first frozen revision 5 candidate, including direct ordinary-execution reproductions. Its later independent study failed the preregistered robust cross-family ranking gate. An engineering response and integrated release are in progress; these examples are not final acceptance or a ready release. No teacher acceptance is recorded yet.

This teacher-only document contains solutions. Keep it off the projected wall and out of the children's handouts. The game has unlimited transient runs; record scored attempts manually.

## Launch and scope

After the final candidate is ready, stop the previous server yourself and run:

```sh
cd /Users/melikhov/Repos/ec-games
./.local/releases/revision5/run.sh
```

Open the teacher page and `/wall` at the usual local URLs. Select **Летучие мыши**. A fresh server assigns six different maps with normal hunger, target **30** and default starts **[314159, 271828, 161803]**. Keep these settings for the table. Do not replace maps or press **Новые старты** halfway through a comparison.

The frozen selected engine is `db2-reactive-v5`: a genuine four-unit recurrent controller, 80 bats, 64 generations, 192 decisions per flight, normal finite hunger limit 180, median of three actual arrival counts. Source fingerprint: `452fda2c3e99738a66879dc24abd6593e45ca2b39329aedae0a58bbc22f9d027`.

## Quick trial

1. On a fresh manual editor, start each team once. Its displayed default must be an actually passing recipe for that map/current audited starts. Scanned or manually edited input must never be overwritten by defaults.
2. Choose one team's three examples below to see passing, middle and strong outcomes. **Быстрый ввод** creates a preview; press that team's **Старт** once. Watch playback or use **Результат** to reveal its raw median.
3. Try a different team to see that a different problem can favor different settings. A complete recipe is ordered **Изменения / Родители / Эхо / Темп**, numbered 1/2/3 left to right. These examples can differ in several choices; they are score-band examples, not isolated causal comparisons.
4. If desired, repeat all six strong examples together to inspect wall readability and responsiveness. Use **Поровну** after resizing; expansion and other teams' runs must remain independent.

## Actual reproducible examples

Each row retains all three counts, including failures. No favorable repeat is selected and no score is clipped. The median is the middle of the three counts; e.g. 37 / 0 / 49 gives 37. Current hunger/target/starts and the map must match the declared scope.

| Team | Initial map | Band | Preview command | Actual three counts | Raw median / 80 |
| --- | --- | --- | --- | --- | --- |
| 1 | corridors / 100 | Passing | `1 E 3 3 1 3` | 31 / 37 / 42 | **37** |
| 1 | corridors / 100 | Middle | `1 E 3 1 2 1` | 54 / 47 / 69 | **54** |
| 1 | corridors / 100 | Strong | `1 E 1 2 3 1` | 79 / 80 / 80 | **80** |
| 2 | branches / 2 | Passing | `2 E 3 3 3 3` | 37 / 0 / 49 | **37** |
| 2 | branches / 2 | Middle | `2 E 1 1 2 3` | 78 / 1 / 54 | **54** |
| 2 | branches / 2 | Strong | `2 E 1 2 3 2` | 80 / 80 / 71 | **80** |
| 3 | foraging / 100 | Passing | `3 E 2 2 1 1` | 43 / 37 / 34 | **37** |
| 3 | foraging / 100 | Middle | `3 E 1 2 2 1` | 0 / 54 / 79 | **54** |
| 3 | foraging / 100 | Strong | `3 E 1 2 3 2` | 80 / 76 / 80 | **80** |
| 4 | corridors / 107 | Passing | `4 E 3 3 2 1` | 23 / 37 / 41 | **37** |
| 4 | corridors / 107 | Middle | `4 E 2 2 1 2` | 53 / 55 / 48 | **53** |
| 4 | corridors / 107 | Strong | `4 E 1 1 2 2` | 77 / 78 / 13 | **77** |
| 5 | branches / 5 | Passing | `5 E 3 3 1 2` | 32 / 40 / 47 | **40** |
| 5 | branches / 5 | Middle | `5 E 2 3 3 2` | 46 / 58 / 55 | **55** |
| 5 | branches / 5 | Strong | `5 E 1 2 2 1` | 73 / 80 / 80 | **80** |
| 6 | foraging / 103 | Passing | `6 E 3 1 2 2` | 37 / 50 / 14 | **37** |
| 6 | foraging / 103 | Middle | `6 E 2 1 2 1` | 54 / 1 / 62 | **54** |
| 6 | foraging / 103 | Strong | `6 E 1 3 3 3` | 80 / 80 / 80 | **80** |

Fresh native full-menu checks evaluate all 81 complete recipes on every initial map over all three offered start triplets. Each map has at least three distinct passing recipes per triplet. All three grade bands are required on the default triplet only; other triplets and additionally prepared maps disclose only bands actually measured. A changed practice target or hunger-off setting does not create a new certificate. Repeating identical settings on unchanged starts should reproduce the same counts.

Evidence: [fresh initial audit summary](../validation/revision5-evidence/frozen-initial/verified-summary.json), [literal direct-check plan](../validation/revision5-evidence/frozen-direct-crosscheck-plan.json). These will be integrated with the calibration branch before release. Historical revision 4 scores in `bats-prototype.md` describe a different engine and should not be used here.

## Observe operation

- Check that teacher benchmark details reveal solutions only on the teacher page, without adding solution controls to the wall.
- Inspect one actual inheritance/demo scene. Its recurrent connections must not be presented as eight direct feature priorities. The five-stage lesson and **Повторять** remain available.
- Try **Новые старты**: a fresh untouched editor should use a passing recipe for that audited triplet; existing results/replays keep their original inputs.
- Prepare new maps separately from ordinary runs. Preparation can be much slower and should report progress/rejections; it must not silently assign an unchecked problem.
- Upload a printed four-choice sheet through the separately revised scanner. Check its exact input before Start. Scanner correctness is recorded separately in [the limited-sheet checklist](scanner-revision5.md).

## Your record

**Candidate release:**

**Teams / recipes actually tried and observed counts:**

**Were passing, middle and strong flocks useful and understandable?**

**Calculation wait / six-pane readability / demo observations:**

**Requested corrections or acceptance statement:**

Blank fields do not mean acceptance. Task/issue status and internal calibration do not verify the teacher trial, fresh phone recognition or actual projector readability. Stop the server with **Control-C** when finished; there is no persistent score history.
