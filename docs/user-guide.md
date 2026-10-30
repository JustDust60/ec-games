# Teacher's guide to the DB-2 games

This guide is English. Quoted controls match the simple Russian interface. The teacher operates the Mac and phone; children fill in the supplied paper forms. You decide which three runs count and record scores yourself. Practice runs are unlimited.

## Launch and stop

Open Terminal and run:

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh
```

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

If you have just changed source code, build before launching:

```sh
./scripts/build.sh
```

This uses cached dependencies offline. On a fresh installation, run `./scripts/setup.sh` once while online instead. See [operations.md](operations.md) for build-cache options.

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

Use the unchanged whole portrait A4 DB-2 forms at their intended 100% print size:

- **01 — Life:** mark one team and 1–12 cells in the 8×8 grid.
- **02 — Bats:** mark one team, one changes option, and one parents option.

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

Use a flat, evenly lit page and an image below 15 MB. JPEG/PNG are convenient; WebP/TIFF are also supported. This Mac supports HEIC conversion, but the actual phone's camera/HEIC path still needs rehearsal. The phone only uploads; it never starts a simulation automatically.

To import an image already on the Mac, use **Загрузить бланк** on the teacher page and follow the same preview flow.

### Review and correct on the Mac

Check the team, game, and selected cells or both bats choices. Compare warnings with the actual sheet. Confidence is not proof that every mark is correct.

For Life, click a cell to fill or clear it. Rows A–H run top to bottom; columns 1–8 run left to right. **A1 is top-left.** A scored 40-step run needs 1–12 unique cells inside that 8×8 area.

For bats, choose one option for **Изменения** and one for **Родители**. If the team is wrong, move the preview to the correct team before making further edits. If no team was read, use the unassigned-sheet area to choose a destination.

A move into a team with another pending sheet is refused so both previews remain available. Review the existing sheet first, or deliberately replace an incorrect preview with a new upload/manual preview. Do not Start incorrect input just to clear it.

When everything is correct, press that team's **Старт** once. This confirms the displayed input and starts that team immediately. The other teams operate independently. Results appear prominently when visual playback ends, or you can jump to the result from the teacher controls.

A fresh preview and Start can repeat exactly the same input as often as wanted. An accidental second confirmation of an already-consumed preview is rejected. There are no attempt limits.

### Unreadable QR or uncertain marks

On the phone, expand **Если код не читается**, choose the form type and clockwise rotation (0°, 90°, 180°, or 270°), and retry the selected image. The Mac upload offers equivalent fallback controls. A decoded unknown form/version is rejected; use the DB-2 sheets.

Retake cropped/blurred pages with all targets visible, or use manual input. Correct uncertain cells/options on the teacher page before Start. Obsolete attempt markings need no correction.

## Manual input

Choose a team and game on the teacher page, edit the Life seed or bats choices, then press **Старт**. **Очистить** clears a seed; the pattern picker loads an example. Large patterns belong to endless/free mode rather than scored 40-step input.

**Быстрый ввод** produces a preview; it does not skip teacher confirmation:

| Command | Meaning |
| --- | --- |
| `3 L C4 D5 E3 E4 E5` | Team 3, Life, those five cells. |
| `3 L P6` | Team 3, Life, the glider preset. |
| `3 E 2 1` | Team 3, bats, changes option 2 and parents option 1. |

The order is **team → L/E → cells/preset or two option numbers**. There is no attempt number. Case/extra spaces do not matter. Coordinates use Latin A–H. Children do not need to write coordinates on their paper forms.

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

## Bats: castle maze and shared starts

![Expanded castle labyrinth with a genuine evolved path](images/user-guide-castle.png)

All teams use the same current branching castle and three shared starting populations. There are wrong branches and dead ends, plus a longer safe route and a shorter route with an extra cost when hunger is enabled. Each run evaluates 80 bats over 60 generations, with 120 inherited movements per individual. Improvement occurs between generations; a bat does not learn a new movement plan during its flight.

| Option | **Изменения** | **Родители** |
| --- | --- | --- |
| 1 | **Редкие**: 1% per movement | **Из 40 лучших** |
| 2 | **Средние**: 5% | **Из 20 лучших** |
| 3 | **Частые**: 20% | **Из 8 лучших** |

The final score is the median arrival count of three repeats, out of 80. Counts 10, 20, 15 therefore give 15. Playback follows a real repeat and real evolved trajectories through the visible castle walls.

Repeating identical settings on the same maze with unchanged shared starts gives the same result. Press **Новые старты** for a new comparison set. **Новый лабиринт** changes the shared course for future runs. Keep one setup for all runs you want to compare fairly. A run already started retains its original course and seeds, so its replay does not change afterward.

### Hunger and food

The teacher's **Голод** selector chooses **Без голода** or **С голодом** for future team runs. Children still fill in only the original mutation and parents choices on paper; there is no extra form field or collection score.

With hunger enabled:

- Flying increases hunger. A larger value means the bat is hungrier.
- Red rune areas increase hunger faster; their markings are actual game rules.
- Food reduces hunger, once per item per bat per flight. All 80 bats get their own chance to eat; one bat cannot take the others' food.
- If the next movement cannot be paid for, the bat stops before moving. Its exhaustion mark differs from a wall collision.
- The small **Голод** meter follows the highlighted leading bat; it is not the sum for the flock.

The standard profile starts at 20 hunger, with a limit of 120. An ordinary move costs 1; a move onto a red rune costs 3 in total. Each food item reduces hunger by 15, down to a minimum of zero. Food is collected after a legal affordable move, so it cannot rescue a bat that cannot pay for that move. These are shared environment rules; the teacher interface deliberately has no separate sliders for them.

![Six active castles, with one hunger meter per team](images/user-guide-active-castles.png)

With hunger disabled, the resource objects/meter are inactive and hidden. Torches remain harmless decoration in both modes. A dead end defeats a movement plan; bats do not suddenly gain sensors or change their inherited plan during a flight. Later generations can evolve a route that avoids it.

### Choosing a target

The initial setup uses **С голодом** and a target of **30**. Calibration found both failures and attainable flocks across all six castles and four starting-population sets. This does not mean every paper choice reaches 30; some choices or starts can produce no arrivals.

Open **Цель**, enter the desired number under **У выхода**, and press **Задать**. Allowed targets are 1–80. You can lower the target for practice, including to 1 for a first escape, while retaining the actual median score.

The large result remains the median of three starts. Zero is shown as failure; a positive result below the run's target is partial progress; reaching its target is shown as success. This display does not choose the three scored attempts for you or change the raw number.

Hunger, target, maze, objects, and starts are captured when Start is confirmed. Changing the shared controls affects future runs and does not recolor or rewrite an older run. For fair comparisons, keep the same environment and starts. Optional practice can explore a different shared preset under teacher control.

The castle textures, sprites, wing animation, and torches are bundled locally. Decoration does not add invisible collision obstacles.

## Playback and results

Teacher playback controls are shared with the wall. **Пауза / Продолжить**, **Сначала**, speed, and **Результат** control the selected current run. **Стоп** stops endless Life; **Изменить** returns to editing. Reset/replay of a finite run does not calculate a new score; starting a fresh run uses the current input/settings.

Calculation can finish before playback. The large result overlay appears when visual playback finishes or you explicitly jump to it, and remains until the next run. The final scene stays underneath. Record the results you choose before replacing a run or restarting the server.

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

This lesson uses a fixed simple single-wall castle course with hunger off and separate demonstration starts. Team maze, hunger, target, or seed changes do not alter it. **Повторять** animates the selected flight at the original readable pace (roughly eight seconds per repeating scene); it does not cycle the whole lesson. The inheritance diagram is static, so the flight loop is disabled there. Paused outcome stages show the completed real route. The example is not a guaranteed winning team setting or evolution beyond generation 60.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Mac page will not open | Run the launch command and wait for the server URL in Terminal. |
| Address already in use | Open the existing server or stop the verified `ec-games` process before launching another. Use `lsof -nP -iTCP:3000 -sTCP:LISTEN` to inspect. |
| Old interface after an update | Run the offline build, restart the server, and reload the browser. |
| Wall differs from teacher | Use the same server/port; keep the connection active. Reopen `/wall` after a server restart. |
| Phone URL will not open | Check Tailscale on both devices, the Mac server, and the Mac's sleep state. Use the rehearsed LAN/hotspot fallback if needed. |
| Uploaded sheet is missing | Check all team previews and the unassigned-sheet area. No group selector is needed. |
| Start is unavailable | Check finite Life's 1–12-cell/paper rules, or both bats choices. Resolve team warnings and wait for current work if necessary. |
| Stale/used preview message | Create a fresh preview or reupload; identical intentional runs are allowed. |
| Photo rejected | Use a supported image below 15 MB, keep all page targets visible, or try JPEG/PNG. |
| Lost connection | Keep the page open to reconnect. A server restart clears transient runs; review inputs again. |
| All projected Life cells moved away | Use Fit, or let the camera follow when the view contains no active cells. |
| Large seed refused in 40-step mode | Switch to **Без конца**, or use 1–12 cells within the paper area. |
| Score vanished after restarting | Expected: no data persistence. Keep competition scores in your own notes. |

## Before the lesson

1. Rehearse the actual phone and printed sheets, including pencil/pen marks and one correction.
2. Confirm the room's Tailscale or shared-Wi-Fi/hotspot path.
3. Check six-up and expanded readability on the real projector; test teacher-to-wall controls.
4. Choose the common bats maze, **Голод**, target and starts; decide when you will change them.
5. Keep the Mac awake, the server terminal open, and manual score notes ready.
6. Start a fresh server if you want empty slots, then open the desired game/demo.

Synthetic fixtures and desktop-browser checks do not establish real printed-photo accuracy, actual phone latency/HEIC behavior, or projector quality. Current measured evidence is recorded in the [current integration report](validation/revision3-integration.md); physical rehearsal remains necessary with your real examples.
