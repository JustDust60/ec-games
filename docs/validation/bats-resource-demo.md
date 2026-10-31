# Simple bats resource/parameter demo — implementation evidence

Implementation `8d46f22`, evidence-only test update `0ad069a`; final handoff `54962c2de0815e0fd3925084ad131e11d05ab3e5` includes integration `3e1e6d7` (Life/transition implementation and later documentation). Worktree is isolated on `feat/bats-resource-demo`.

## Requested scope and implementation

The five original manual teaching stages and readable motion-loop clock remain. The actual teaching course remains 100×80, start [10,40], target [88,40], target radius5 and the original single wall [[44,0,8,54]]. Only its runtime clone gains normal hunger, food at [36,58]/[66,58] with radius5 and one nonblocking risky patch [54,54,10,8]. No wall/route/topology or team course changed. The frozen engine/generator source was not edited.

Short Russian notes explain echo distance and its hunger cost, pace/energy versus display speed, parent count, mutation strength, hunger, food relief and risky tiles. Notes appear only at appropriate existing demo stages. The leading bat's hunger meter reads its actual replay hunger vector, and arrows point to actual food/risk positions. The original sensing rays, inherited values, terminal-state guards and stage2 non-motion inheritance diagram remain.

## Red/green and actual effects

The first real public-HTTP RED retained the literal simple geometry but failed hunger.enabled=true because the old demo disabled hunger and cleared food/runes. After only runtime-clone configuration the same case passed. The next real-Chrome RED failed on the absent echo/parameter explanation; the added five-stage text/meter/callouts made it pass.

The genuine new demo's three repeat counts are **61/64/69**, raw median **64/80**. This is a teaching run with target1, not a new team-map certificate. The measured median-repeat replays for generations1 and128 together contain126 actual food pickups; all126 produce a hunger decrease. Among comparable non-collision two-unit moves with no pickup,48 steps wholly inside the risky patch increase hunger by about5.9, versus about1.9 for5,683 clearly outside steps. These are native traces, not fabricated paths or an expected-value formula cloned from the engine. An initial sampling assertion mislabeled the rectangle's inclusive edge as outside; the test now uses the public map's closed bounds and clear outside controls, with no app change.

## Checks

- **4 new public HTTP/real-Chrome cases pass**, including same-map/team isolation, all four parameter explanations, actual hunger values, original five-stage loop/manual behavior and 390×844 /1024×768 layout. Final focused rerun after the Life integration merge:4passed in6.4s. Screenshots were visually inspected; no overflow and readable map/control area.
- **9 existing relevant Chrome cases pass** in19.3s: all classic teaching/pattern/loop/clicker/phone cases, actual sensing/inheritance, narrow inheritance panel, terminal sensor hiding and full connection-label teaching.
- **10 revision2/revision3 HTTP cases pass** (6+4). Two old demo-only assertions now expect hunger enabled plus nonempty food/runes; existing team hunger-off assertions remain. Simple geometry, positive actual evolution, team separation and settings-independent demo caching remain tested.
- Optimized native build, TypeScript/production build, strict release Clippy, Rust1.88 formatting and whitespace checks pass. A final native/web rebuild and focused4-case run also passed after the nonoverlapping Life merge; later merged changes were documentation only.

The correct browser invocation runs from the worktree's `web` directory with the pinned installed Playwright CLI and existing isolated-runtime fixture, `DB2_TEST_BINARY` selecting the owned optimized candidate, selected model/checksum/ORT environment and `DB2_TEST_URL` disabling only the unrelated global Playwright server. An accidental invocation from the repository root caused three static-route errors because that fixture resolves cwd relatively; rerunning in its required web directory passed without app/test-assertion changes. Owned servers stopped in every path. Existing common-fixture tests used a separately owned ephemeral server stopped in finally.

Visual artifacts: `/private/tmp/ec-games-resource-demo-390.png` and `...-1024.png`. The readable eight-second teaching loop itself is unchanged.

## Preserved identities and isolation

Engine/maps SHA-256 remains d77410dc1afc48ee973e73990413959ad3c445b10c433c7fb9ea65011f51e000. Qualified pool remains e6510a112fd9b28b180363381852f381b40a8be900b7874bbac7be85f472b7b0. Model remains f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61. Scanner/model/training/policy assets were not edited. Original packages, root installed files, current session and port3000 were not touched. No actual-projector or fresh camera-readiness claim is made.

All work is committed; borrowed node_modules symlink and incidental owned test-results directory removed. Own build target `/private/tmp/ec-games-bats-resource-target` is idle and may be reused sequentially for staging. Separate merger/review/package handoff belongs to the coordinator.
