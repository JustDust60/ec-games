# Teacher's guide to the DB-2 games

This guide is English. Quoted controls match the simple Russian interface. The teacher operates the Mac and phone; children choose settings on paper. The selected classroom build is ready for the [three quick bats runs](trials/bats-revision5-2.md) and [limited-sheet scanner trial](trials/scanner-revision5.md). Bats have certified passing setups and initial score examples on their checked profiles. Q46 A parks stricter ranking research; its failed studies stay recorded. Fresh physical scanner readiness remains provisional. The previous server stays in place until you switch it yourself. You decide which three runs count and record scores yourself. Practice runs are unlimited.

## Launch and stop

The selected classroom build is staged separately. To launch it, stop the old server with **Control-C in its own Terminal**, then run:

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh
```

After switching releases, reload every open teacher, wall and phone tab to load the revised interface. On the Mac, use **Command-R**.

The main launcher delegates to the unchanged `.local/releases/revision5-classroom-refinements/run.sh` package launcher. It selects the classroom-refinement build (`6272385`, G128, game fingerprint `d77410dc…`), retaining the second-freeze game, certificates and scanner. Its scanner software checks and review are complete; fresh physical-photo acceptance is pending. Further controller tuning is parked; archived experiments do not change this package. Any future changed engine needs a different release directory and new source-bound evidence.

Do not run two servers on port 3000. A switch clears current transient runs, so record any wanted scores first. Tailscale uses the same local port and needs no new URL.

Leave that terminal open. The Rust server serves the whole app and runs simulations and local recognition. Normal operation needs no Node server, Python process, model download, or cloud service.

| Purpose | URL on the Mac |
| --- | --- |
| Teacher controls | [http://127.0.0.1:3000/](http://127.0.0.1:3000/) |
| Projected six-team wall | [http://127.0.0.1:3000/wall](http://127.0.0.1:3000/wall) |
| Direct team view, example team 3 | [http://127.0.0.1:3000/team/3](http://127.0.0.1:3000/team/3) |
| Direct demonstration view | [http://127.0.0.1:3000/demo](http://127.0.0.1:3000/demo) |
| Phone capture over private Tailscale | [https://macos.tail5ba253.ts.net/capture](https://macos.tail5ba253.ts.net/capture) |

The private phone URL needs Tailscale connected on both devices, the Mac awake, and this server running. Network setup and the shared-Wi-Fi/hotspot fallback are in [operations.md](operations.md).

To stop, press **Control-C in the server terminal**. Start again with the same command. Each server launch starts with empty team slots; there are no groups, saved attempts, or restart recovery. Record any wanted scores before stopping. Refreshing only the browser reconnects to the current server and does not clear runs.

The selected source checkout matches this package's application code and certificates. Use the staged command above for the complete reviewed installation. Source rebuilds replace the checkout's separate installed files; they do not change the package selected by `scripts/run.sh`. To deliberately run a rebuilt checkout, use `./target/release/ec-games` from the repository root:

```sh
./scripts/build.sh
```

This uses cached dependencies offline and replaces the checkout's built files. While a user-owned app is running from the checkout, use `scripts/stage-release.sh` with a new directory and prepared candidate model directory instead. On a fresh installation, run `./scripts/setup.sh` once while online instead. See [operations.md](operations.md) for build-cache options.

## Set up the teacher and projector windows

![Teacher controls on the Mac](images/user-guide-teacher.png)

1. Use the Mac's extended-display mode.
2. Keep the teacher page on the Mac.
3. Click **Экран команд** (or open the wall URL) in another browser window and move it to the projected display.
4. Use **На весь экран** on the wall if desired. Browsers require an explicit click for fullscreen; Escape exits it.
5. Choose the game and control the teams from the teacher page. The wall follows shared server state.

The wall uses six panes in a 3×2 layout. Thin dividers divide the available viewport. Drag a divider to give adjacent panes more space. Use **Развернуть команду N** to fill the wall with that team; **Все 6** restores the grid. Other runners continue. Direct `/team/N` URLs are useful on an additional display.

Press **Поровну** on the main wall to restore six equal panes after resizing. It resets both row and column dividers and exits an expanded pane. **Все 6** only leaves the expanded view and keeps your previous pane sizes. Neither action changes runs, results, drafts, playback, or fullscreen.

![Six-pane projected wall with example results](images/user-guide-overview.png)

These screenshots use generated rehearsal inputs, not children's results.

The clean wall is for viewing. Inputs, uploads, settings, and playback controls live on the teacher page. Keep the teacher window open while operating; you can reload the wall without starting runs again.

## First five-minute walkthrough

1. Start the app and open both teacher and wall pages.
2. Use the teacher's demonstration controls and choose **Мигалка** under **Паттерны**.
3. Press **Дальше** several times to explain births and disappearances; try **Назад**.
4. Press **Повторять** to repeat the selected pattern in motion; press it again to stop. Manual **Дальше / Назад** also stops the loop.
5. Choose an advanced pattern card, such as **Пульсар**, and try **Повторять**.
6. Select the bats demo to see a genuine evolved route through the castle.
7. Return to the team wall and run a simple Life seed. Practice does not consume an allowance.

## Paper → phone → preview → Start

### Prepare the sheet

Use whole portrait A4 sheets at **100% / Actual Size**, one sheet per page:

- **Life:** the original DB-2 sheet; mark one team and at least one cell in the 8×8 grid; all 64 cells are allowed. The older printed twelve-cell instruction no longer applies.
- **New bats sheet:** [print-ready four-choice PDF](../output/pdf/bats-form-v4.pdf); mark one team and one option each for Изменения, Родители, Эхо and Темп. The selected classroom package recognizes this exact four-choice layout; the older checkout installation still requires manual entry.
- **Legacy bats sheet:** camera-preview support remains available for the old two-choice layout. It cannot encode Эхо or Темп. The old printed mutation percentages describe the previous game model; review choices against the current controls.

Fill the chosen squares clearly with black or dark-blue pen/marker. Leave other squares empty. Faint pencil, ticks, crosses and erased marks are not the supported first-release protocol.

Ignore the old printed attempt boxes. Blank, marked, or conflicting attempt boxes do not affect recognition. You track scored runs yourself.

Keep the whole page, four corner targets, and QR visible. The player reference is not an input form. The QR identifies the form template; it is not a website link, team number, or unique sheet ID. Open the capture page first.

### Upload from the phone

![Phone capture after a successful upload](images/user-guide-phone.png)

1. Connect both devices to Tailscale and start the Mac server.
2. Open [the private capture page](https://macos.tail5ba253.ts.net/capture).
3. Tap **Снять бланк**. Depending on the browser, this opens the camera or a photo/file chooser.
4. Photograph the entire sheet and accept the picture. Upload starts automatically.
5. Wait for the success message. If no team was confidently read, choose it on the Mac.
6. Use **Следующий бланк** for another sheet.

Use a flat, evenly lit page and an image below 15 MB. JPEG/PNG are convenient; WebP/TIFF are also supported. The selected reader supports native local HEIC preparation. Your supplied Life HEIC is a development regression; fresh phone/night/daylight behavior still needs separate rehearsal. The phone only uploads; it never starts a simulation automatically. Fresh real-phone/night/daylight validation follows [the limited-sheet checklist](trials/scanner-revision5.md); synthetic checks and the development photograph do not establish that readiness.

To import a saved photo or one-page PDF on the Mac, use **Загрузить бланк** on the teacher page and follow the same preview flow. On the phone, **Выбрать фото или скан** opens the saved-file picker while **Снять бланк** keeps the normal camera path.

### Optional Apple document scan

1. In Files, open the document-scanning command; alternatively scan in Notes. Capture exactly one full sheet, including the QR and four printed corner targets. Start with a color/minimally filtered scan.
2. Save the single-page PDF into Files, preferably **On My iPhone** if you want device-local storage; iCloud is not required by this app.
3. Return to the private `/capture` page, tap **Выбрать фото или скан**, and select the saved PDF. The Mac renders and reads it locally.
4. Review the usual team/cells/four choices on the Mac and press **Старт** once.

Keep the file below 15 MB. Password-protected, malformed or multiple-page PDFs are rejected; save one page per file. A PDF is not started automatically. Safari's ordinary camera button does not directly invoke the Notes scanner, and no untested Shortcut is required. Native Apple capture may help framing/skew; actual retry improvement on your phone is still a physical trial. [Apple's document-scanning procedure](https://support.apple.com/en-us/108963).

Your supplied `IMG_3800.HEIC` reads exactly as team 6 with B6/C5/D5/D6/D7/G1/G2/G3 under the unchanged frozen reader. Its earlier phone rejection was not reproduced from the saved file. Trying that saved photo through **Выбрать фото или скан** can help separate capture from recognition. The current scanner weights were saved in a read-only local snapshot before PDF-adapter changes and remain unchanged.

### Review and correct on the Mac

Check the team, game, and selected cells or all four bats choices. Compare any highlighted uncertain fields with the actual sheet. Locally uncertain marks stay unselected; Start remains blocked until you review them. Clear empty cells do not require individual confirmation. Confidence is not proof that every mark is correct.

For Life, click a cell to fill or clear it. A highlighted uncertain cell starts empty: click it if it should be filled, or use **Оставить пустыми** after checking that the remaining highlighted cells are empty. Rows A–H run top to bottom; columns 1–8 run left to right. **A1 is top-left.** A scored 40-step run needs at least one unique cell inside that 8×8 area; there is no twelve-cell cap, and all 64 can be used.

For bats, choose one option each for **Изменения**, **Родители**, **Эхо**, and **Темп**. An old scan leaves the last two unselected; Start stays unavailable until you choose both explicitly. If the team is wrong, move the preview to the correct team. Your current corrections and completed review move with it; fields you have not reviewed still require attention. If no team was read, use the unassigned-sheet area to choose a destination.

A move into a team with another pending sheet is refused so both previews remain available. Review the existing sheet first, or deliberately replace an incorrect preview with a new upload/manual preview. Do not Start incorrect input just to clear it.

When everything is correct, press that team's **Старт** once. This confirms the displayed input and starts that team immediately. The other teams operate independently. Results appear prominently when visual playback ends, or you can jump to the result from the teacher controls.

A fresh preview and Start can repeat exactly the same input as often as wanted. An accidental second confirmation of an already-consumed preview is rejected. There are no attempt limits.

### Unreadable QR or uncertain marks

On the phone, expand **Если код не читается**, choose the form type and clockwise rotation (0°, 90°, 180°, or 270°), and retry the selected image. The Mac upload offers equivalent fallback controls. A decoded unknown form/version is rejected. The new four-choice bats sheet has a distinct QR. Choose its exact form type if a fallback is necessary; do not force it through the old two-choice layout.

A globally poor photograph requests a retake and leaves any previous preview and run intact. Retake cropped/blurred pages with all targets visible, or use manual input. Review locally uncertain cells/options on the teacher page before Start, explicitly confirming empty cells where appropriate. Obsolete attempt markings need no correction.

## Manual input

Choose a team and game on the teacher page, edit the Life seed or bats choices, then press **Старт**. **Очистить** clears a seed; the pattern picker loads an example. Large patterns belong to endless/free mode rather than scored 40-step input.

**Быстрый ввод** produces a preview; it does not skip teacher confirmation:

| Command | Meaning |
| --- | --- |
| `3 L C4 D5 E3 E4 E5` | Team 3, Life, those five cells. |
| `3 L P6` | Team 3, Life, the glider preset. |
| `3 E 3 3 3 2` | Team 3, bats, changes 3, parents 3, echo 3, pace 2. |
| `3 E 2 1` | Legacy incomplete bats preview; explicitly choose echo and pace before Start. |

The order is **team → L/E → cells/preset or four option numbers**. Bats option order is **Изменения / Родители / Эхо / Темп**, numbered left to right as 1/2/3. There is no attempt number. Case/extra spaces do not matter. Coordinates use Latin A–H. Children do not need to write coordinates on their paper forms.

## Life: scored runs and endless exploration

Choose **40 шагов** for a scored run. Only the seed is limited to the paper grid; subsequent evolution has unbounded coordinates and does not wrap or hit an edge. The finite replay uses a stable view fitted to the whole 40-step result.

At the end, the large colored values show:

| Goal | Meaning |
| --- | --- |
| **Нашествие** | Largest population from step 0 through 40; the first step reaching it is also available. |
| **Пульс** | Exact repeat period greater than one, without moving. A still pattern does not qualify. |
| **Беглец** | If the complete final pattern is the original translated after 40 steps, the larger horizontal/vertical displacement. A detached glider alone does not qualify. |
| **—** | No qualifying result for that goal. |

Choose **Без конца** for free exploration. Larger presets and editing beyond the paper area are allowed. This advances the actual Rust Life world past generation 40; it does not replay the same 40 frames. Current population and peak are observations for free play, not a finite competition score.

In the free editor, click the scene to toggle a cell. **Shift-drag** pans; the mouse wheel/trackpad scroll zooms around the pointer. During playback, ordinary dragging pans too. **Вместить** fits the current living pattern. These gestures let you place or inspect cells beyond the starting area. During endless playback, pan/zoom keeps the source readable; Fit frames the current pattern. If all active cells leave the viewport, the camera follows their center at the current zoom. Cells outside the visible area continue evolving. A glider gun can keep emitting gliders without forcing the source to shrink continually.

Teacher controls pause/resume, reset to the original seed, or stop endless evolution. The app retains a bounded recent frame buffer rather than an accumulating history. A resource safety pause is explicit; it never silently deletes off-screen cells. If a safety pause appears, reset or simplify the seed.

## Bats: four choices and individual castles

![Expanded castle labyrinth with a genuine evolved path](images/user-guide-castle.png)

Each team starts with a different genuinely generated, qualified castle. There are three families: corridors, branching paths and food/rune problems. They contain dead ends. Every offered problem must have at least three distinct complete recipes with verified passing medians on each offered start triplet. Initial six problems also have actual passing (30–44), middle (45–64) and strong (65–80) examples on the default triplet. This does not mean every choice succeeds, or that every additional map/start triplet has all three bands. The [revision 4 trial](trials/bats-prototype.md) and [first-freeze revision 5 record](trials/bats-revision5.md) are historical. Use the [retained second-freeze trial](trials/bats-revision5-2.md) for this package. A future changed engine needs its own source-bound trial.

Each run evolves **80 bats over 128 generations**, with up to **192 decisions per flight**, and repeats that evolution three times. A bat reacts to local echoes, the exit direction, visible food/danger and a bounded memory of 20 recent coarse locations. Wall bumps are recoverable and cost time/hunger. Each bat has four small recurrent memory units. Its 57 inherited connection values evolve between generations; its internal state changes during an actual flight. No prepared winning route or controller is supplied. The paper-recognition network is a separate system.

| Choice | Left: 1 | Middle: 2 | Right: 3 |
| --- | --- | --- | --- |
| **Изменения** | **Мягкие** | **Средние** | **Смелые** |
| **Родители** | **Много**: best 40 | **Средне**: best 20 | **Мало**: best 8 |
| **Эхо** | **Близко**: range 4 | **Средне**: range 10 | **Далеко**: range 20 |
| **Темп** | **Медленно**: 1 unit/decision | **Обычно**: 2 | **Быстро**: 3 |

Changes control early exploration and the magnitude of later inherited changes. The three late per-connection perturbation magnitudes are 0.05 / 0.5 / 1.0; fresh random immigrants taper away before scoring. Parents controls how many of the best bats can breed. Farther echo costs more hunger. Faster flight costs more per distance and gives fewer opportunities to turn per distance. Bigger values are not universally better. A team's **Карта** disclosure shows its family, seed, qualification and actual setting explanations.

The large result is the **raw median of three final arrival counts, out of 80**. Counts 10, 20, 15 give 15. Zero is failure, a positive result below the target is amber, and a result at/above target is green. There is no automatic normalized leaderboard across different maps. You choose awards and record the three scored runs manually; practice is unlimited.

### Maps, preparation and starts

- Open a team's **Карта**, then **Новая карта**, to replace only its future problem from checked inventory. Existing results/replays keep their original problem.
- Open shared **Карты**, then **Новые карты всем**, to assign six different qualified problems. This does not generate or qualify new ones.
- **Подготовить карты** starts a bounded background job requesting six additional qualified maps. It reports actual progress and rejected candidates. **Отменить подготовку** cancels it. The page shows cancellation in progress and enables another preparation only when the worker has stopped. Preparation grows transient inventory and does not assign maps; explicitly replace one or all afterward.
- Initial qualification evaluates all 81 complete recipes over three declared start triplets. Additional-map preparation may stop when it has actually found three distinct passing recipes on every triplet. Preparation is separate from ordinary runs and can take much longer; progress and rejected candidates remain visible. Cancellation/failure keeps current assignments and accepted partial inventory.
- **Новые старты** cycles the three disclosed, audited random-start triplets. It does not select arbitrary unchecked starts or inject prepared genomes. Keep the same map, hunger, target and starts for a one-choice comparison.

Initial assignments, run slots and additionally prepared inventory reset on a server restart. Browser refresh reconnects to the running server. A missing/stale qualified pool blocks Start instead of silently offering an unchecked problem. Rebuild the current source/assets if that diagnostic appears.

A fresh server uses normal hunger and target **30**. A fresh untouched manual bats editor starts from an actually passing recipe for its current map and audited starts. Scanned, incomplete or manually changed inputs are never filled from this default. Repeating a recipe on the same map and unchanged starts gives the same score. Different maps have different useful recipes and difficulty; a qualification certificate states what was actually tested, not that all maps are equally difficult or that every future random evolution wins.

### Hunger, food and costs

The shared **Голод** selector chooses **Без голода** or **С голодом** for future runs. Hunger-off is free practice: resource costs, food and danger are inactive and the normal-profile balance claim does not apply. Decorative torches never hurt bats.

With hunger enabled, larger numbers mean hungrier bats. Hunger starts at **10** and is limited to **180**. Each decision pays for sensing: **0.1 / 0.4 / 1.0** for echo levels 1/2/3. Movement costs **0.5 / 0.75 / 1.1 per crossed unit** for pace levels 1/2/3. One diagonal unit counts the same as one straight unit. Red runes add **2 per crossed unit**. A wall aborts the whole stride, leaves the bat in place and costs sensing plus **1.5**. It may recover on a later decision.

A food item reduces hunger by **24**, once per item per bat per flight, down to zero. Each bat has its own pickup opportunity. The complete proposed movement must be affordable before moving or collecting food. Food cannot rescue an unaffordable stride. A clear pace-3/echo-2 decision costs `0.4 + 3 × 1.1 = 3.7`; one rune unit makes it 5.7 before food.

![Six active castles, with one hunger meter per team](images/user-guide-active-castles.png)

The small **Голод** meter follows the highlighted leading bat, not the sum for the flock. A bump flash differs from a hunger stop. Sensors and memory describe actual local observations; bats cannot see a hidden global route.

### Choosing a target

Open **Цель**, enter **У выхода**, and press **Задать**. Targets are 1–80. You can lower the target for practice while retaining the actual raw median. Qualification metadata still describes the target/profile that was checked; changing the goal does not recertify the map.

Map, four choices, hunger, target and starts are captured when Start is confirmed. Changing future settings does not rewrite an existing result or replay. The large result remains hidden until playback finishes or you press **Результат**.

The castle textures, sprites, wing animation and torches are bundled locally. Decoration adds no invisible collision obstacles.

## Playback and results

Teacher playback controls are shared with the wall. **Пауза / Продолжить**, **Сначала**, speed, and **Результат** control the selected current run. **Стоп** stops endless Life; **Изменить** returns to editing. Reset/replay of a finite run does not calculate a new score; starting a fresh run uses the current input/settings.

Calculation can finish before playback. The next generation is prepared during the current flight so generation switches are brief. At **1×**, each displayed bat generation has an eight-second flight (currently five flights, about 40 seconds total). Movement follows the recorded route smoothly between steps; calculation time and scores do not change. Choose a higher speed or **Результат** when you want to move on sooner. The large result overlay appears when visual playback finishes or you explicitly jump to it, and remains until the next run. The final scene stays underneath. Record the results you choose before replacing a run or restarting the server.

## Demonstrations

Use the teacher's demo controls to put the explanation on the wall; the direct `/demo` page is another view. Demos are unscored and leave team inputs/runs separate.

### Life patterns

![Annotated Pulsar transition with births and disappearances](images/user-guide-life-demo.png)

The restored light teaching page has miniature cards under **Паттерны**, with basic and advanced sections:

- Original eight: block, beehive, blinker, toad, beacon, glider, lightweight spaceship, and R-pentomino.
- Added examples: Pulsar (period 3), pentadecathlon (period 15), Acorn (long development), Diehard (empty at step 130), and the canonical Gosper gun (a moving glider every 30 steps).

![Teacher's pattern cards and manual demonstration controls](images/user-guide-classic-controls.png)

Select a pattern card and use **Дальше**, **Назад**, or reset for annotated explanations. Highlights/arrows show births, disappearances, repeats, and displacement. **Повторять** is the single motion control: press it to repeat the current example, and press again to return to the manual explanation. Selecting a card or navigating manually stops the loop. Looping an example resets its presentation; endless free Life is the separate real continuing simulation.

Keyboard/clicker shortcuts when not typing:

- Right arrow, Page Down, or Space: next stage.
- Left arrow or Page Up: previous stage.

The teacher controls the explanation stage; the loop does not advance the whole lesson or switch through a playlist. Choosing another pattern cancels old requests/timing. Large previews fit their actual bounds, and large presets can still be used in free mode without weakening scored-run restrictions.

### Bats example

![Actual bats crossover and mutation explanation](images/user-guide-bats-demo.png)

Click **Показ мышей** for the original five teaching stages: initial flights, selected parents, crossover/mutation, later generations, and a successful route. The inheritance diagram uses actual engine data.

This lesson retains the same fixed simple single-wall course, start and exit. It now uses normal hunger, two food locations and one nonblocking risky patch, with separate demonstration starts. No more complicated maze is added. The five existing stages explain **Эхо** and **Темп**, **Родители**, **Изменения**, and resources. The live hunger meter grows during real flight; food lowers hunger, and risky floor raises it faster. Arrows identify real food/risk locations. The parameter notes explain direct effects and costs rather than promise an always-best choice. Team maze, hunger, target, or seed changes do not alter it. **Повторять** animates the selected flight at the original readable pace (roughly eight seconds per repeating scene); it does not cycle the whole lesson. The inheritance diagram is static, so the flight loop is disabled there. Paused outcome stages show the completed real route. The example is independent of team maps and is not a guaranteed winning team recipe. Actual generations and flight limits come from the current engine metadata. The sensing stages show real observations and bounded memory; the inheritance diagram shows actual parent/child values and mutations. At a terminal step with no new observation, stale sensor rays are hidden and the completed route remains visible.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Mac page will not open | Run the launch command and wait for the server URL in Terminal. |
| Address already in use | Open the existing server or stop the verified `ec-games` process before launching another. Use `lsof -nP -iTCP:3000 -sTCP:LISTEN` to inspect. |
| Old interface after an update | Check that you launched the staged release rather than the previous checkout binary, then reload the browser. |
| Wall differs from teacher | Use the same server/port; keep the connection active. Reopen `/wall` after a server restart. |
| Phone URL will not open | Check Tailscale on both devices, the Mac server, and the Mac's sleep state. Use the rehearsed LAN/hotspot fallback if needed. |
| Uploaded sheet is missing | Check all team previews and the unassigned-sheet area. No group selector is needed. |
| Start is unavailable | Check finite Life's nonempty 8×8 seed rule, or all four bats choices. If a legacy preview is missing echo/pace, select them explicitly; also wait for a conflicting map/settings confirmation to finish. Resolve team warnings and wait for current work if necessary. |
| Stale/used preview message | Create a fresh preview or reupload; identical intentional runs are allowed. |
| Photo rejected | Use a supported image below 15 MB, keep all page targets visible, or try JPEG/PNG. |
| Lost connection | Keep the page open to reconnect. A server restart clears transient runs; review inputs again. |
| All projected Life cells moved away | Use Fit, or let the camera follow when the view contains no active cells. |
| Large seed refused in 40-step mode | Use a nonempty seed within the paper area, or switch to **Без конца** for a larger starting area. |
| Score vanished after restarting | Expected: no data persistence. Keep competition scores in your own notes. |

## Before the lesson

1. Rehearse the actual phone and printed sheets, using clear dark fills and one explicit uncertain-field correction.
2. Confirm the room's Tailscale or shared-Wi-Fi/hotspot path.
3. Check six-up and expanded readability on the real projector; test teacher-to-wall controls.
4. Check all six different bats maps, **Голод**, target and starts; decide when you will change them.
5. Keep the Mac awake, the server terminal open, and manual score notes ready.
6. Start a fresh server if you want empty slots, then open the desired game/demo.

Synthetic fixtures and desktop-browser checks do not establish real printed-photo accuracy, actual phone latency/HEIC behavior, or projector quality. The [classroom handoff report](validation/classroom-revision5-handoff.md) records revision 5 software/performance evidence. The revision 4 reports are historical; physical rehearsal remains necessary with fresh real examples. Reserve distinct sheets/photos for validation rather than tuning on every spare copy.
