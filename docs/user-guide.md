# Teacher's guide to the DB-2 games

This guide explains everyday operation. The guide is English; quoted button names match the Russian interface. The teacher operates the Mac and phone. Children fill in the supplied paper forms.

## Quick start

The application is already built on this Mac, and its private Tailscale address is configured.

| Device | Open |
| --- | --- |
| Mac: all six teams | [http://127.0.0.1:3000](http://127.0.0.1:3000) |
| Phone, with Tailscale connected | [https://macos.tail5ba253.ts.net/capture](https://macos.tail5ba253.ts.net/capture) |
| Optional large view for team 3 | [http://127.0.0.1:3000/team/3](http://127.0.0.1:3000/team/3) |

If the Mac page opens, the server is already running. Start using it; another server is unnecessary.

If the server has stopped, open Terminal and run:

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh
```

Leave that terminal open. Open the Mac link in Chrome or another current browser. Stop the server with **Control-C in its terminal**. The same command starts it again with the same stored attempts.

Normal operation needs no build command, Node server, model download, or cloud inference. One-time installation/rebuilding is covered in [operations.md](operations.md).

### First five-minute walkthrough

1. Open the Mac page.
2. Select **Показ** at the top.
3. Choose **Мигалка**, then press **Дальше** several times. Try **Назад** and the reset arrow.
4. Choose **Показ мышей** to step through a successful bats example.
5. Return to **Жизнь** or **Летучие мыши** when you want to use the team runners.

These demos are unscored and do not use team attempts. Use a separate rehearsal store before practicing regular Start actions, as described next.

## Rehearsal data and a fresh lesson

Pressing **Старт** in a normal runner registers an attempt. Reloading the page or restarting the server does not erase it. Life has three attempts per team/group; bats has two.

For practice, stop the running server first and launch:

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh --data-dir .local/rehearsal
```

For the actual lesson, stop the practice server and choose a fresh directory:

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh --data-dir .local/classroom-2026-10-31
```

Use that same classroom command when restarting during the lesson: it restores that lesson's state. For another clean rehearsal/lesson, use another new directory name. Existing directories retain their attempts.

The default command without `--data-dir` uses `.local/state`. Changing a folder name preserves the old folder; it does not erase earlier work. Run one server at a time on port 3000.

### If the existing server has no visible terminal

Find its process:

```sh
lsof -nP -iTCP:3000 -sTCP:LISTEN
```

Find the row whose **COMMAND is `ec-games`**. Stop that verified process using its PID:

```sh
kill PID_FROM_EC_GAMES_ROW
```

Replace `PID_FROM_EC_GAMES_ROW` with the number in that row. Then launch the desired command above. The lock file is normal; deleting it is not a way to stop a server.

## Know the main screen

![Six team runners with example rehearsal results](images/user-guide-overview.png)

The screenshot contains example rehearsal results, not children's results.

| Control | Use |
| --- | --- |
| **Жизнь** | Show Life inputs and replays. |
| **Летучие мыши** | Show bats settings and replays. |
| **Показ** | Open the separate click-through demos. |
| **Группа: Пи1 / Пи2** | Select the classroom group whose runners you are operating. |
| **Всё готово** | The browser is connected to the local server. |
| **Загрузить бланк** | Import an image already on the Mac. |
| **Снять бланк** | Open the capture page; use its private URL on the phone. |
| **Команда 1–6** | Each team's independent runner. |
| **↗** beside a team | Open a larger dedicated view for that team. |
| **Быстрый ввод** | Type the concise input command instead of scanning. |

One overview is enough to display all six teams on a classroom screen. Separate team windows are optional.

**Choose the same group on the Mac and phone.** The group is not printed in the QR and is not automatically synchronized between devices. After switching to Пи2, change the phone's group too. Check the group in any already-open dedicated windows; refresh them or change their selector as needed.

Changing the game tab changes the display/input mode. It does not erase previous attempts or cancel calculations. A newly arriving form may show its own game in the relevant runner.

## Normal workflow: paper → phone → Mac → Start

### 1. Prepare the sheet

Use the unchanged whole, portrait A4 DB-2 input forms:

- **01 — Life:** one team, one attempt, and 1–12 marked cells in the 8×8 grid.
- **02 — Bats:** one team, one attempt, one changes option, and one parents option.

Use the supplied forms at their intended 100% print size. Keep the entire page, four corner targets, and QR visible. The two-page player reference is not an input form.

The QR identifies the template. It is not a web address, team number, or unique sheet ID. Open the capture page first; do not use the phone's ordinary QR reader to launch the game.

### 2. Take the photo on the phone

![Phone capture page](images/user-guide-phone.png)

1. Connect both devices to Tailscale and keep the Mac server running.
2. Open [the phone capture page](https://macos.tail5ba253.ts.net/capture).
3. Select the correct **Группа**.
4. Tap **Снять бланк**. Depending on the browser, this opens the camera or a photo/file chooser.
5. Photograph the entire sheet. Accept the picture in the phone's camera dialog.
6. Upload starts automatically. Wait for **Готово · команда …** or the message asking you to choose a team on the computer.
7. For the next sheet, tap **Следующий бланк**.

Use an evenly lit, reasonably flat page with all four targets in frame. Keep the photo below the displayed 15 MB limit. JPEG and PNG are convenient choices; WebP and TIFF are also supported. HEIC conversion is implemented on this Mac, but the actual phone's HEIC behavior still needs rehearsal.

The phone uploads only. Reviewing, editing, and **Старт** happen on the Mac.

### 3. Check the preview on the Mac

The draft appears in its detected team's card without starting a simulation. Check:

1. Group, team, game, and attempt.
2. The Life cells, or both bats choices.
3. Any highlighted cells or warning text.

For Life, click a cell to fill or clear it. Letters A–H are rows from top to bottom; numbers 1–8 are columns from left to right. **A1 is top-left.** The counter must show 1–12 selected cells.

For bats, click the required option in each block. A missing attempt or missing choice must be selected before Start becomes available.

If the team is wrong, use **Команда** in the preview's footer to move the sheet to the correct runner. **Move it first, then make the cell/choice corrections in its destination card.** Check the preview again after moving it.

That move stays within the current group. If the upload went to the wrong group, select the intended group on the phone and upload it again.

### 4. Start that team

Press **Старт** in that team's card. This confirms the displayed values, registers the attempt, and starts it immediately. Other teams can continue independently; there is no six-sheet batch-start requirement.

The calculation finishes independently of playback. Results appear automatically when calculated, while the replay may still be running. There is no separate scoring action.

The teacher records any results/winners they need. The app shows the current runner/result; record earlier results before replacing them with later attempts.

## When the scan needs help

### No team was read

On the Mac, find **Нужно выбрать команду** below the import area. Choose the team and press **Передать**. Review the sheet in that runner, correct any other missing fields, and press **Старт** only when ready.

### The destination team already has a pending sheet

The move is refused and both previews are preserved. Check the existing sheet first. Complete that team's legitimate pending attempt before moving the other sheet there.

To replace an incorrect pending preview deliberately, import the correct sheet for that team again or enter a correct **Быстрый ввод** command. A new preview replaces that team's previous pending preview without using an attempt. Do not Start incorrect input just to clear a card.

### The QR cannot be read

On the phone, expand **Если код не читается**:

1. Choose **Жизнь** or **Летучие мыши** under **Бланк**.
2. Choose the clockwise correction under **Повернуть фото**: none, 90°, 180°, or 270°.
3. Press **Прочитать ещё раз** to retry the selected image.
4. Check the reconstruction on the Mac before Start.

The Mac import control offers equivalent type/rotation correction after an unreadable-code error. A decoded unknown layout/version is rejected; use the correct DB-2 sheet.

### Uncertain cells or multiple marked options

Read the warning and compare the preview with the paper. Correct cells directly, select exactly one option per bats block, and select the actual attempt. A warning is a request to review; confidence is not proof that every mark is correct.

### The sheet is already an image on the Mac

Click **Загрузить бланк**, choose the image, and follow the same preview → corrections → **Старт** flow. This also works without phone networking.

## Manual input without a camera

### Graphical input

Choose the game, use the team's cell grid or choice buttons, select **Попытка**, then press **Старт**. For Life, **Образец…** loads one of the six ordinary example patterns; **Очистить** clears the selected seed cells.

### Fast input

Type a command into **Быстрый ввод** at the bottom and press **Показать**. That produces a preview in the named runner. Check/edit it, then press the runner's **Старт**.

| Example | Meaning |
| --- | --- |
| `3 L 2 C4 D5 E3 E4 E5` | Team 3, Life, attempt 2, those five live cells. |
| `3 L 2 P6` | Team 3, Life, attempt 2, the exact glider preset. |
| `3 E 1 2 1` | Team 3, bats, attempt 1, changes option 2 and parents option 1. |

The order is **team → L/E → attempt → cells/preset or two option numbers**. Case and extra spaces do not matter. Coordinates use Latin A–H. The fast-input box does not require children to write coordinates on their forms.

## Reading results and controlling playback

### Life

Life runs for 40 steps. The paper's 8×8 grid defines the start; the simulated pattern can grow or move beyond it.

| Display | Meaning |
| --- | --- |
| **Нашествие** | Largest live population from step 0 through 40. The small **шаг** underneath is the first step attaining that maximum. |
| **Пульс** | Exact repeat period greater than one, without shifting position. A still pattern does not earn Pulse. |
| **Беглец** | Whole-pattern travel score after 40 steps: the larger horizontal/vertical displacement, rather than their sum. Detached moving pieces do not qualify by themselves. |
| **—** | The pattern did not qualify for that nomination. |

The animated caption's current cell count can differ from the final **Нашествие** score. They describe different things.

### Bats

The application evaluates 80 bats over 60 generations and three shared starting seeds. Each individual follows an inherited movement plan; improvement occurs between generations.

| Option number | **Изменения** | **Родители** |
| --- | --- | --- |
| 1 | **Редкие**: 1% change probability per movement | **Из 40 лучших** |
| 2 | **Средние**: 5% | **Из 20 лучших** |
| 3 | **Частые**: 20% | **Из 8 лучших** |

**Три старта** lists the three final arrival counts. **У выхода · итог** is their median, out of 80. For example, counts 10, 20, 15 have median 15. The replay initially selects the repeat corresponding to the median; use the **Старт …** selector to watch another one.

The generation selector offers **1, 10, 20, 40, 60 пок.** Normal playback shows selected generations as a short overview. The second attempt may change both settings and always begins afresh.

### Shared replay controls

| Control | Effect |
| --- | --- |
| **Ⅱ / ▶** | Pause or continue the animation. |
| **↺** | Replay from the beginning. |
| **½× / 1× / 2× / 4×** | Change playback speed. |
| **Изменить** | Return to input editing for a later attempt. |

These controls do not change the calculated result or consume another attempt. **Изменить does not undo a registered attempt.** When preparing another regular run, choose its actual unused attempt number.

At **1×**, normal Life playback lasts about 30 seconds and the bats overview about 35 seconds. The result is calculated independently; you can prepare another team's input while these replays continue.

## Presenting the demos

Choose **Показ**. Demos leave team attempts and current runs untouched.

### Life examples

![Annotated Life demo](images/user-guide-life-demo.png)

Select **Блок**, **Улей**, **Мигалка**, **Жаба**, **Маяк**, or **Глайдер**. Use **Дальше**, **Назад**, and the reset arrow. Stages highlight births, disappearances, repeats, and movement; some clicks reveal an explanation before advancing the actual generation.

Keyboard/clicker controls while the demo is visible:

- **Right arrow, Page Down, or Space:** next stage.
- **Left arrow or Page Up:** previous stage.

Keyboard shortcuts are ignored while typing in an input/select control. **Свободная игра** reveals P7/P8; keep those reserve examples for the agreed free-play portion.

### Bats example

![Bats inheritance and mutation demo](images/user-guide-bats-demo.png)

Click **Показ мышей**, then step through with the same navigation. The five stages show initial flights, selected parents, a new movement plan with marked changes, later progress, and a successful flight. This is a genuine evolved example using a separate demo start, not a guaranteed winning competition setting.

## Changing groups, restarting, and preserving work

- Change **Группа** to move between Пи1 and Пи2. They have independent attempts/results within the chosen data folder. Switching does not erase either group.
- Set the same group on the phone and in each relevant Mac window.
- Restarting with the same `--data-dir` restores registered runs and their results; interrupted calculations resume.
- A browser refresh reconnects. Recheck pending previews afterward: cell/choice corrections made locally before Start may need to be repeated.
- A fresh data folder creates a clean session. Returning to an older folder restores its existing attempts; it does not reset them.

The interface does not offer an attempt-overwrite/reset button or a historical-results browser. Keep the teacher's score notes as results appear.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| Mac page will not open | Start the server in Terminal; wait for `DB-2 server: http://127.0.0.1:3000`. |
| `Cannot lock runtime directory` / address already in use | A server may already be running. Open its page or stop the verified `ec-games` process before restarting. |
| Phone cannot open its URL | Check Tailscale on both devices and the running Mac server. Try the shared-Wi-Fi/hotspot procedure in [operations.md](operations.md#same-wi-fi-or-hotspot-fallback). |
| Phone says uploaded but nothing appears | Check that Mac and phone show the same group; check all six cards and **Нужно выбрать команду**. |
| **Старт** is disabled | Select an attempt; Life needs 1–12 cells, bats needs both choices. Wait if that runner is still calculating. |
| Duplicate-attempt message | That group/team/game/attempt is already registered. Check the actual sheet/attempt number. Reloading does not make it unused. Use a separate rehearsal folder for fresh practice. |
| Photo is too large or unsupported | Use an image below 15 MB; try JPEG/PNG or import a converted image on the Mac. |
| Cropped targets / unreadable sheet | Retake the whole page with all four targets visible, or use manual input. |
| **Нет связи · пробуем снова** | Keep the page open; it retries. Check/restart the server with the same data directory. Recheck the preview before Start. |
| Animation stopped but results are visible | It may be paused or finished. Press **▶** or **↺**. |

## Before the lesson

1. Rehearse with the actual phone and real printed sheets, including pencil/pen marks and a correction.
2. Confirm the chosen Wi-Fi/hotspot or Tailscale path works in the room.
3. Check all six cards are readable on the actual display; the optional dedicated views can make one team larger.
4. Stop preparation and start the intended fresh lesson data folder.
5. Match the group on Mac and phone, and open the desired game/demo.
6. Keep the Mac awake, the server terminal open, and your manual score notes ready.

Synthetic scans and browser tests have passed. Actual printed-photo accuracy, the phone camera/HEIC path, and classroom conditions remain the physical checks to finish with your examples. Detailed measured results are in [integration validation](validation/integration.md).
