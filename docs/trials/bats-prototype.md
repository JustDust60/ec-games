# Bats prototype: teacher trial

**Draft — release cases and measured expectations are not populated yet.** Do not use this as acceptance of the new controller. The app is kept stopped; launch instructions below apply once the validated prototype handoff is ready.

The purpose is to try the actual game before freezing new paper fields. Use the Mac teacher page and a separate projected wall; no new printed sheet or scanner weights are needed for this trial. Use the four manual controls for game comparisons. Existing bats sheets describe the older plan model and lack Эхо and Темп; use them for capture/preview checks, review the current profile definitions and manually choose the missing traits.

## Start the trial

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh
```

Open `http://127.0.0.1:3000/` and `http://127.0.0.1:3000/wall` in separate windows. Select **Летучие мыши**. Keep normal hunger and the documented target, and leave the shared starts unchanged for the exact comparisons below. A restart returns the initial assignments; a browser refresh reconnects without clearing runs.

Each team has a different map. The large result is its raw median out of 80, compared with the common target. There is no automatic cross-map ranking. Awards remain your decision. Map families/qualification help comparison but do not prove identical difficulty.

## Three core comparisons

The final handoff will fill this table from the frozen release and real public-HTTP evaluation. Expected values are not invented. Recipe order is **Изменения / Родители / Эхо / Темп**; a command creates a preview and the team's **Старт** confirms it.

| Case | Initial team/map and starts | Recipe or preview command | Measured expectation | Your observation |
| --- | --- | --- | --- | --- |
| Attainable flock | Pending final release evidence | Pending | Pending | |
| Useful change on another family | Pending final release evidence | Pending | Pending | |
| Weak choice and one-cost tradeoff | Pending final release evidence | Pending | Pending | |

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

**Corrections wanted before paper design:**

- [ ] I ran the representative cases and accept these four choices for paper design.
- [ ] I want the changes recorded above before paper design.

**Your notes / acceptance statement:**

Blank fields are not approval. This manual record is separate from app attempts/history; the app still keeps only current transient runners. No task checkbox or source status automatically verifies an outcome. The final game/scanner plan proceeds from your actual trial observations.

## Stop

Press **Control-C** in the server terminal. Record any results you want before stopping: there is no app persistence. Real phone camera/HEIC, classroom transport and projector readability require your actual equipment; desktop/synthetic measurements do not establish them.
