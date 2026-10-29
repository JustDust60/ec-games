# Revision 2: a simulation wall with compact controls

Research date: 2026-10-29. Status: design recommendation for discovery, not an agreed specification. No application code was changed and no server was started for this research.

The latest request makes the animation the main content. Keep six stable team positions, make one pane expandable inside the same browser tab, and move occasional teacher controls into one compact operator drawer. The existing Rust service, TypeScript UI, Canvas renderer, and CSS Grid are sufficient for this change; the reviewed interaction patterns do not establish a need for a UI framework or docking library.

## Scope and evidence

Reviewed local evidence: [overview screenshot](../images/user-guide-overview.png), [main.ts](../../web/src/main.ts), [runner.ts](../../web/src/runner.ts), [demos.ts](../../web/src/demos.ts), and [style.css](../../web/src/style.css). This is a static screenshot and source review, not an observation of the current app running. Display scaling, the intended projector, and viewing distance still need confirmation.

The latest user corrections supersede the earlier attempt/group workflow: unlimited reruns, no attempt selector, no Pi1/Pi2 selector, no result history management, and teacher-managed competition records. They do not remove the editable scan preview or the explicit Start action. Game-facing text stays in simple Russian; code and documentation stay in English.

## What the current interface spends space on

The six stable positions, visible team identity, editable preview, explicit Start, and annotated demos are useful foundations. The problem is the amount of permanent surrounding UI.

| Current element | Effect on the requested use | Proposed treatment |
| --- | --- | --- |
| 94 px brand/navigation header, large title, eyebrow, connection copy | Uses about 10% of the screenshot height before any team appears | Replace with one compact floating operator control; show connection text when there is a problem |
| Separate workspace caption and repeated preview/Start instructions | Repeats a workflow that the controls can express | Remove from the idle wall; retain contextual guidance only at the relevant action |
| Outer margins, 16 px gutters, rounded cards, shadows, card padding | Makes each simulation look like a small dashboard widget | Use near-edge-to-edge tiles with thin separators |
| Team badge plus “Команда N”, status pill, separate footer | Duplicates identity and allocates permanent rows to temporary states | One compact team label over the scene; local status only when it matters |
| Attempt selectors and group selector | Add decisions the teacher explicitly does not need | Remove rather than relocate |
| Always-visible fast input and its second Start reminder | Reserves a full bottom row for an occasional operator action | Put text input in the operator drawer with a direct shortcut if useful |
| Separate metrics row with small numbers and smaller labels | Competes with the animation while under-emphasizing the result | Show large, short, colored result numbers at the agreed end point, over the top of the pane |
| Small ↗ link to a new `/team/N` tab | “Expand” opens another surface; the dedicated layout still has a 1000 px maximum width and padding | Add in-place maximize/restore; keep a separate link only if a second display is actually required |
| Life editor fixed to an 8×8 button board | Makes the visible space seem like the simulation boundary | Present the paper seed area as an optional guide inside the larger world view; decide pan/zoom behavior separately |
| Demo sidebar, explanation block, permanent navigation block | Explanations and controls occupy large regions even when the scene is the focus | Keep one short caption near its highlighted cells, compact playback controls, and a clearly labeled pattern picker |
| P7/P8 hidden under the small “Свободная игра” toggle | The label does not describe the advanced examples; the user already missed them | Use an explicit “Узоры” picker with visible basic/advanced sections |

In the 1440×900 overview screenshot, the six replay canvases appear to be approximately 424×160 px each. That is about 407,000 px, or **31% of the viewport**. This is a manual estimate from the screenshot, not a DOM measurement. Changing typography alone will not recover the missing space: the header, card structure, permanent rows, and margins must change.

## Relevant existing interfaces

These are interaction references, not suggested runtime dependencies. They demonstrate established ways of separating a content wall, a focused view, and occasional operator controls. They are not evidence that any particular layout has been validated with this class.

| Reference | Documented behavior | Application here |
| --- | --- | --- |
| OBS Studio Multiview/projectors | Multiview shows multiple scenes together, offers optional labels and outlines, fills its output frame, and supports windowed or fullscreen projection | Treat team labels as small overlays on content. Keep the overview distinct from a single scene. Avoid dashboard cards around every tile. [Official documentation](https://obsproject.com/kb/power-of-projectors), [official Multiview screenshot](https://obsproject.com/media/pages/kb/power-of-projectors/a795975a6d-1767490280/pasted-image-0-6.png) |
| Blender area maximize/fullscreen | A maximized area fills the application window and has a return action. Fullscreen area is a distinct, more reduced presentation | Make expand reversible in place, preserve the six-pane arrangement, and name the difference between focus and browser fullscreen. Retain a visible restore control rather than borrowing Blender’s hover-only exit. [Official English manual, archived version](https://docs.blender.org/manual/en/2.81/interface/window_system/areas.html), [official 4.5 manual](https://docs.blender.org/manual/it/4.5/interface/window_system/areas.html) |
| VS Code layout modes | Full Screen, Zen Mode, and Centered Layout are separate modes: screen coverage, removal of UI, and centering are different decisions | Borrow hiding of occasional chrome and a single layout control. Do not center a narrow content column: this project needs the available width. [Official documentation](https://code.visualstudio.com/docs/configure/custom-layout), [official layout-picker screenshot](https://code.visualstudio.com/assets/docs/configure/custom-layout/customize-layout-dropdown.png) |

The Blender English latest/4.5 pages could not be fetched during research. The English archived manual and the current official 4.5 translation agree on the relevant maximize/restore pattern; no Blender API or version-specific dependency is proposed.

## Two layout alternatives

### A. Equal six-pane wall plus in-place focus — recommended

Use the complete browser content viewport (`100dvh`) for a fixed 3×2 grid on the classroom desktop. Use zero outer padding and approximately 1–2 px separators. Each pane owns a canvas that fills its tile. Overlay a short team label and a small expand control; keep the scene under them instead of allocating card rows. A compact global control opens operator settings. No vertical page scrolling at the target classroom resolution.

At 1440×900, 2 px grid gaps leave roughly 479×449 px per pane before overlays. This is a geometric proposal, not a measured implementation result. The near-square tiles would give Life substantially more usable area than the current shallow canvases. Preserve the logical game aspect ratio and scale the camera; do not stretch cells or bat sprites to fit.

Expanding a pane temporarily gives it the whole app viewport. A visible “Все 6” button restores the exact grid and team positions. Expanding must not create a new run, reset a replay, or change another team’s input. Keep state separate from the layout so resizing is a view operation.

Benefits: largest equal view for every team, predictable team positions, one simple reversible focus interaction, small implementation surface. Tradeoff: while focused, the other five scenes are hidden. The desired behavior of those hidden runners needs an explicit decision.

### B. Focused pane with five thumbnails

Keep a large selected scene and a narrow strip of the other five team views. A thumbnail selects the focus; “Все 6” restores the equal grid. Retain the same operator drawer and scene overlays as A.

Benefits: teacher can inspect one simulation while retaining awareness of the rest. Tradeoffs: the focused pane cannot use the whole viewport, thumbnails may be too small for children to read, and it adds another responsive layout and camera state. This is appropriate only if monitoring the other five during focus is important. Do not add draggable docking, arbitrary splitting, or saved layouts without a concrete classroom need.

## Recommended interaction detail

**Wall and operator controls.** One compact, labeled control such as “Управление” should expose game/demo switching, phone capture, text entry, presets, and occasional settings. Which controls stay in a tiny visible bar versus the drawer is a discovery decision. Do not replace the current clutter with a row of unexplained icons. Keep pane expansion and the primary action discoverable with mouse, touch, and keyboard. Avoid controls that appear only on hover. A warning about an uncertain scan belongs to its affected pane or preview, not to six idle instruction blocks.

**Preview and running.** Display the editable seed or bat setup in the same large scene region used by the simulation. Show a clear “Старт” at confirmation time; provide editing tools when editing, playback controls when playing, and a clear rerun action when finished. Preserve one explicit confirmation before a scanned draft runs. Removing attempts does not mean that a repeated network request should create two starts.

**Results.** Place large result numbers near the top of the finished pane, with brief Russian category labels. Keep labels or symbols as well as color so results do not depend on color recognition. Do not show “attempt 1/2/3,” a team ranking, or historical results. Whether results appear when computation finishes or when the animation reaches its end must be settled; these are currently different events. Avoid invented normalization or a combined score that changes the numerical contract.

**Life world and camera.** Separate the unbounded world from its current camera view. The existing paper seed area can be indicated without becoming a wall. A fixed initial camera, following moving cells, and automatic fit-to-live-cells produce different classroom experiences; no option is assumed here. Endless mode also needs an explicit stop/pause and a decision about whether goal results continue updating.

**Demos.** Keep the large scene, short Russian caption, and arrows/highlights at the objects they explain. A compact persistent “Узоры” control opens a picker listing all available patterns, with clear “Простые” and “Сложнее” sections if those labels are approved. Do not hide advanced patterns behind “Свободная игра.” Put “Назад”, play/pause, “Дальше”, and a labeled “Повторять” switch together. Manual click-through and autoplay should remain distinguishable. “Repeat” could mean the current annotated sequence, unannotated simulation, or a playlist; this is an unanswered product decision, not an implementation detail. A looping sequence must still be interruptible by the teacher.

**Castle art.** Keep game decoration inside the scene: castle walls, torches, bats, exits, and subtle ambient effects. Do not add decorative dashboard frames around six views. Clearly separate solid collision walls from background masonry, and ensure hazards and exits remain legible at six-pane scale. Asset and maze mechanics research belongs in the companion workstream.

## Browser fullscreen is separate from pane focus

In-app pane focus only changes CSS/layout. It works without requesting browser fullscreen and should always be available. Browser fullscreen is an optional, separate action such as “На весь экран” on the app shell. It removes browser chrome when the browser grants it, while the app can still show either six panes or one focused pane.

`requestFullscreen()` is asynchronous, may reject, and requires transient user activation. Call it from an explicit click/key interaction, handle failure, and keep the normal viewport layout usable. Observe `fullscreenchange` and `document.fullscreenElement` rather than assuming that a button click succeeded. [MDN requestFullscreen documentation](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen), [MDN Fullscreen API documentation](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API)

The browser may use Esc to leave fullscreen, and changing tabs/apps can leave it too. Do not rely on a page key handler receiving that first Esc or try to trap the teacher in the display. Maintain a visible restore action; support Esc for closing the drawer or restoring an in-app focus view when the page receives it. No keyboard-lock feature is needed. [MDN fullscreen guide](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API/Guide)

## Lightweight implementation and useful checks

Retain the current DOM/TypeScript plus Canvas approach. CSS Grid handles the equal wall; a single selected-team state handles focus. Keep viewport size and device pixel ratio in rendering setup, and use resize observation to redraw when a pane changes size. All art, labels, fonts if needed, and weights remain local assets. The layout needs no runtime web service or external CDN.

Proposed visual acceptance target, subject to the spec: at the agreed classroom viewport, six panes are visible without page scrolling; canvas rectangles occupy at least 95% of the viewport; during normal playback at least 90% of the viewport is unobscured scene area. Measure both canvas bounds and overlay coverage so a full-size canvas covered by UI does not count as success. These are proposed targets, not achieved measurements.

Check overview, editable preview, running, finished result, focused pane, error, and demo states at the actual target resolution. Verify direct expand/restore, drawer open/close, return to all six, accessible focus order, and fullscreen failure/exit. Use behavior tests for view state and control semantics; use screenshots/manual inspection for area and readability. Do not create pixel-exact tests for decorative styling.

## Decisions still needed from the teacher

1. Is this one projected desktop containing six team panes, or are physical secondary displays involved? What resolution and viewing distance must be readable?
2. Choose equal wall plus full-pane focus (A), or focus plus visible thumbnails (B). In focused mode, should hidden runners continue animating, pause visual playback, or keep computing while playback waits?
3. Should the compact operator bar remain visible, or should only a labeled drawer trigger remain during playback? A hover-only control is not recommended.
4. When should result numbers appear, and should the frozen final scene remain behind them? Which Life categories should be simultaneously visible at six-pane size?
5. How should the Life camera behave when live cells leave the initial view? Does endless mode show live goal numbers, or only let children observe the evolving pattern?
6. Should “Repeat” loop the current annotated example, run its simulation continuously, or cycle selected examples? Should captions stay on screen for a fixed delay or wait for a teacher click?
7. Should advanced examples be listed alongside basic examples or in a plainly named “Сложнее” section? Should a demo first open at the first example or at the picker?

These answers should be recorded in the project discovery file before implementation. Blank answers do not select the recommendation.
