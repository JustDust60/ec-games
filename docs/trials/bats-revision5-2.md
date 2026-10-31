# Classroom bats: three quick score examples

This is the selected classroom build under answered Q46 A. Its six initial maps have checked passing defaults and three score bands; every offered map/audited start triplet retains three verified passing recipes. Its stricter cross-family ranking test failed and is now parked research, not a classroom release blocker. These examples belong only to this exact second-freeze package and must not be copied into a later engine's trial.

This is teacher-only material. Children still choose four settings on paper and do not see solutions. Practice runs are unlimited; you choose and record scored runs manually.

## Launch and conditions

Stop any previous server yourself, then run:

```sh
cd /Users/melikhov/Repos/ec-games
./.local/releases/revision5-classroom-refinements/run.sh
```

Reload teacher and wall tabs. This classroom-refinement package is pinned at source `6272385`, engine `db2-reactive-v5-2`, fingerprint `d77410dc1afc48ee973e73990413959ad3c445b10c433c7fb9ea65011f51e000`: 80 bats, 128 generations, 192 decisions, median of three actual repeats. At 1×, five displayed flights now take eight seconds each. Calculation and raw scores are unchanged from the original second-freeze `11c0073` engine; all three vectors below were reproduced again through the new main launcher. Later bats candidates use another directory.

Use a fresh server's initial maps, **С голодом**, target **30**, starts `[314159, 271828, 161803]`. Keep team 5 on **branches / 5**; leave maps and starts unchanged during the comparison.

## Three quick runs

Enter each command in **Быстрый ввод**, press **Показать**, then team 5's **Старт**. Watch the flight or press **Результат**. Each example is a complete configuration, ordered **Изменения / Родители / Эхо / Темп**. Several choices differ, so these are score-band examples, not a one-dial causal comparison.

| Band | Preview command | Actual three counts | Raw median / 80 |
| --- | --- | --- | --- |
| Passing | `5 E 3 3 1 3` | 45 / 31 / 37 | **37** |
| Middle | `5 E 1 3 1 3` | 54 / 0 / 64 | **54** |
| Strong | `5 E 1 1 3 2` | 75 / 80 / 79 | **79** |

All three exact vectors were reproduced through ordinary execution as well as native qualification. The middle example deliberately retains its zero repeat; no favorable repeat is selected. Evidence: [literal direct-check plan](../validation/revision5-evidence/freeze2/direct-crosscheck-plan.json), [retained direct experiments](../validation/revision5-evidence/freeze2/direct-crosscheck/manifest.json), [independent integrated review](../validation/revision5-integrated-review.md), [actual playback-package example check](../validation/revision5-evidence/smooth-bat-launcher.json), and [combined refinement-package reproduction](../validation/revision5-evidence/classroom-refinements-package.json).

For a six-pane check, start all six untouched manual defaults on a fresh server. Their checked default-profile medians are **80 / 76 / 79 / 78 / 79 / 79**. Map details and teacher examples stay on the teacher page. Use **Поровну** after dragging dividers; expand one team and restore **Все 6**. Keep the projected wall free of solution details.

The [scanner trial](scanner-revision5.md) can run independently using the same package. A rejected scan or an uploaded preview must not replace a running result; one explicit Start runs the confirmed replacement.

## Your observations

**Cases actually run and observed counts:**

**Calculation wait, six-pane readability and demonstration observations:**

**Useful differences, problems or requested corrections:**

**Any acceptance statement and its scope:**

Blank fields do not mean acceptance. This trial cannot verify a future changed engine or fresh phone/daylight recognition. The retained global ranking failure stays visible regardless of these three passing examples; Q46 A changes its release role, not its result. Stop the server yourself with Control-C when finished.
