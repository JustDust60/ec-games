# Revision 3 classic demonstrations

Validated on 2026-10-30 with Node 24, Chrome and the real local HTTP application. This is focused demo acceptance; the integrated release and physical classroom rehearsal are separate checks.

## Delivered behavior

The teacher demo restores the cream sidebar, miniature cards, framed board, separate captions and manual navigation. All 13 Life patterns are grouped under **Паттерны**. Their thumbnails fit the actual seed bounds; browser inspection confirmed that every source cell is inside its SVG viewBox, including 48 Pulsar cells and 36 gun cells. The wall retains the same teaching frame/captions and hides the teacher controls.

One **Повторять** button repeats the selected pattern or bats generation. Back/Next/reset and changing examples stop repetition. Life keeps its 90 ms generation pace; bats use 55 ms per tick and a 145-tick cycle, approximately 8 seconds. The five bats stages retain real inheritance metadata. The crossover diagram stays static and disables repetition. Paused parent/later/success scenes show the actual completed flight; the introduction shows its starting flock.

## Red → green evidence

Five browser regressions were added at the approved real HTTP/browser seam, without replacing application modules:

- Pattern cards and one shared repeat control: initially 0 cards instead of 13; green after restoring the teaching component.
- Selected bats flight: the previous motion control advanced through generations 10/20/40; green when it repeats generation 1 without advancing the lesson.
- Focused Space activation: the document clicker handler intercepted the button's Space key; green after respecting native button activation while preserving arrow shortcuts.
- Phone-sized teacher controls: the bottom controls extended to 862 px in an 844 px viewport; green after retaining the mobile toolbar height allowance.
- Paused successful flight: the initial flock remained visible under **Путь найден**; green after rendering the genuine final flight positions.

Six existing demo cases also pass: least-period captions, real inheritance/manual stages, discoverable advanced patterns shared with the wall, late catalogue loading, caption/highlight pixel bounds at 1440×900/900×600/390×844, and motion/resize caption stability.

## Commands and results

```sh
source scripts/build-env.sh
npm --prefix web run build
DB2_TEST_URL=http://127.0.0.1:3036 npm --prefix web run test:ui -- \
  classic-demos.spec.ts revision2.spec.ts review-fixes.spec.ts \
  --grep 'classic teaching|bats repeat|Space activates|phone-sized teacher|paused successful|stable blocks|bats use|advanced patterns|late real pattern|Life demo cells|fast Life motion' \
  --output=/private/tmp/ec-games-revision3-demo-results
```

TypeScript/Vite build passed. All 11 selected browser cases passed against the previous runtime (20.0 s) and then against the revision 3 Rust debug runtime (22.1 s). The latter's public demo replay confirmed one wall `[44,0,8,54]`, disabled hunger, target 1, 80 genuine individuals and 36 arrivals in the median repeat at generation 60. The UI obtains these trajectories and the inheritance example through the normal demo/run/replay endpoints.

Desktop Life annotations, the crossover diagram and the phone-sized teacher layout were visually inspected. No cloud assets or services were introduced. The isolated test server was stopped after checking; the user-facing app was not started. This focused pass does not establish optimized release performance, physical camera recognition, phone transport or projector readability.
