# Equal-pane wall reset verification

Implemented the independently settled reset request from issue #12. No maze, demo, simulation, API, or persistence behavior changed.

The main wall now has a compact **Поровну** button with accessible name **Сделать все окна равными**. It resets both divider axes and their handles in place, clears shared focus, and preserves the existing runners. Dedicated team pages keep their existing return action; demo mode hides the wall tools. **Все 6** remains focus-only and preserves an unequal layout.

## Red → green

The new real-browser flow first failed at the absent reset button after successfully creating a run/draft and resizing both axes. After implementation, it passed. It observes actual visible pane rectangles rather than private divider variables, then verifies:

- Six panes return to equal width and equal height after both axes were resized.
- Focus-only **Все 6** still preserves the resized widths.
- Reset from a focused pane returns all six equal panes.
- The original paused run ID/playback, pending draft, and game remain unchanged.
- The browser stays in actual fullscreen, and the reset control is hidden during demos.

## Checks

- Strict TypeScript/Vite build passed; JavaScript is about 60.36 kB before compression.
- New browser regression passed (one case).
- Existing viewport/focus and divider-preservation regressions passed (two cases, no skips).
- `git diff --check` passed.

Checks used an owned isolated loopback server on port 3029. It was stopped afterward; no user-owned process or port 3000 was used. These checks require no physical phone or projector and make no new claims about them.

## Independent code review

The root reviewer inspected the integrated change at `d1ab241` using the code-review skill. No actionable finding was identified. Security, performance, correctness, and maintainability were rated good for this bounded change: literal control text introduces no input boundary; one shared layout updater resets the existing grid; the runner objects and game state are preserved; and the real-browser regression covers geometry, shared focus, fullscreen, and retained run/draft state. No simulation or runtime change requires a broader Rust/model rerun.
