# Bats prototype: teacher trial

**Ready for your trial.** Internal release checks passed; your hands-on acceptance is still pending. The app is stopped so you can launch it yourself. Tested controller: `db2-reactive-v4-1`, compact rules, 80 bats / 32 generations / 96 decisions / three repeats. See [integrated evidence](../validation/revision4-integration.md).

The purpose is to try the actual game before accepting the final controls and migrating the scanner. Use the Mac teacher page and a separate projected wall; no scanner-weight changes are needed for this trial. The new four-choice paper design was delivered early at your printshop request; it currently uses manual entry. Use the four manual controls for game comparisons. Existing bats sheets describe the older plan model and lack Эхо and Темп; use them for capture/preview checks, review the current profile definitions and manually choose the missing traits.

## Start the trial

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh
```

Open `http://127.0.0.1:3000/` and `http://127.0.0.1:3000/wall` in separate windows. Select **Летучие мыши**. Keep normal hunger and the documented target, and leave the shared starts unchanged for the exact comparisons below. A restart returns the initial assignments; a browser refresh reconnects without clearing runs.

Each team has a different map. The large result is its raw median out of 80, compared with the common target. There is no automatic cross-map ranking. Awards remain your decision. Map families/qualification help comparison but do not prove identical difficulty.

## Three core comparisons: six runs

Recipe order is **Изменения / Родители / Эхо / Темп**, each numbered left-to-right 1/2/3. A command in **Быстрый ввод** creates a preview; the team's **Старт** confirms it. On a fresh server, keep **С голодом**, target **30**, and default starts `[314159,271828,161803]`. Do not press **Новые старты** or replace maps for these exact comparisons.

The counts below come from actual frozen-engine public-HTTP qualification records, not predictions. The final optimized release rehearsal independently reproduced all six initial strong cases. If your map differs, restart the server to restore initial assignments before using the table; a browser refresh alone does not reset them.

| Pair | Initial team / map | First command and raw median | Change one choice | Second command and raw median | Your observation |
| --- | --- | --- | --- | --- | --- |
| A: make a corridor flight fast enough | Team 1, corridors / 100 | `1 E 1 1 1 1` → **0** | Pace: 1 → 2 | `1 E 1 1 1 2` → **79** (repeats 79/77/80) | |
| B: slower turns help a different problem | Team 2, branches / 2 | `2 E 3 2 1 2` → **0** | Pace: 2 → 1 | `2 E 3 2 1 1` → **75** (75/66/80) | |
| C: stronger early exploration helps | Team 3, foraging / 100 | `3 E 1 3 3 2` → **0** (74/0/0) | Changes: 1 → 3 | `3 E 3 3 3 2` → **80** (80/80/72) | |

Pairs A/B show that faster is not always better. Pair C demonstrates why the score is the median of three: a single repeat with 74 arrivals does not turn two failed repeats into a successful median.

Optional additional one-choice checks, on those same initial maps/starts:

| Choice | Commands | Actual medians |
| --- | --- | --- |
| Parents, team 2 | `2 E 3 3 2 1`, then `2 E 3 2 2 1` | **0 → 77** (winning repeats 77/76/77) |
| Echo, team 2 | `2 E 3 2 3 1`, then `2 E 3 2 1 1` | **0 → 75** |
| Pace, team 3 | `3 E 3 3 3 1`, then `3 E 3 3 3 2` | **0 → 80** |

For a six-pane successful-flock demonstration on a fresh server:

| Team | Initial map | Preview command | Raw median |
| --- | --- | --- | --- |
| 1 | corridors / 100 | `1 E 1 1 1 2` | 79 |
| 2 | branches / 2 | `2 E 3 2 2 1` | 77 |
| 3 | foraging / 100 | `3 E 3 3 3 2` | 80 |
| 4 | corridors / 107 | `4 E 3 3 2 2` | 79 |
| 5 | branches / 5 | `5 E 1 1 1 2` | 80 |
| 6 | foraging / 103 | `6 E 3 2 2 2` | 80 |

These examples do not mean the best-eight parent pool or any complete recipe always wins. Frozen independent evaluation found no complete recipe within five of best on every case. Best-eight parents did contain a case-best recipe in every tested slice, a disclosed bias; holding the other choices fixed still produced meaningful wins for all three parent levels. See [the calibration report](../validation/revision4-calibration.md).

For each comparison, run once, watch some flight/evolution, then use **Результат** if you want to jump to the number. Use **Изменить** to change one choice and Start a fresh run on the same map/starts. Identical input on unchanged starts should reproduce the same number. Do not use new starts or replace the map halfway through a paired comparison.

Check whether the difference is understandable: farther echo costs hunger; faster movement has a hunger/maneuvering cost; changed learning settings should alter actual evolution. A wall bump spends time/hunger and may be recovered from. No bat receives a precomputed path. The five-stage demo explains the actual controller and inheritance; **Повторять** loops the selected flight rather than advancing the whole lesson.

## Optional operating checks

- Expand a team, drag dividers, then use **Поровну**; runs and inputs should remain intact.
- Prepare additional maps and observe progress. Preparation time is separate from ordinary run time. Existing assignments/results should stay unchanged until you explicitly replace a problem. A failed/cancelled preparation must keep the old setup.
- Replace one team's future problem and run it; an old replay must retain its old map/settings.
- Upload an existing bats sheet. Check its team and old two choices, explicitly choose the two missing abilities, then Start once. Upload must not run automatically.
- Open the bats demo, navigate manually, repeat a flight and inspect the inheritance stage. Also check one Life pattern/endless run if you want to verify familiar controls.

## Trial record

**Build / controller version:**

**Cases actually run and observed results:**

**Did the four choices feel understandable and useful?**

**Calculation/preparation wait and wall readability:**

**Corrections wanted before scanner migration/final control acceptance:**

- [ ] I ran the representative cases and accept these four choices for scanner adaptation.
- [ ] I want the changes recorded above before scanner adaptation.

**Your notes / acceptance statement:**

Blank fields are not approval. This manual record is separate from app attempts/history; the app still keeps only current transient runners. No task checkbox or source status automatically verifies an outcome. The final game/scanner plan proceeds from your actual trial observations.

## Stop

Press **Control-C** in the server terminal. Record any results you want before stopping: there is no app persistence. Real phone camera/HEIC, classroom transport and projector readability require your actual equipment; desktop/synthetic measurements do not establish them.
