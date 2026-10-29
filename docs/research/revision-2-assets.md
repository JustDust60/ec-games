# Castle and Halloween asset options for the bats revision

Research date: 2026-10-29. Scope: existing free 2D art suitable for locally bundled browser Canvas rendering and six simultaneous playfields. This note recommends assets; it does not change the game, maze, numerical contract, or runtime.

## Recommendation

Use **0x72 DungeonTileset II** for a dark stone castle, with a small animated bat from **MoikMellah**. Use the castle pack's torch art if its downloaded animation layout is convenient; otherwise use **XLIVE99's six-frame torch**. These sources explicitly declare CC0. This produces the requested generic fantasy setting without needing official Dungeons & Dragons artwork. The more cheerful alternative is **Kenney Tiny Dungeon**. The final style remains a user decision. [0x72](https://0x72.itch.io/dungeontileset-ii), [bat](https://opengameart.org/content/bat-32x32), [torch](https://opengameart.org/content/animated-pixel-torch), [Tiny Dungeon](https://kenney.nl/assets/tiny-dungeon).

Visual judgments below come from the publishers' own previews. They are design assessments, not measured classroom readability or performance results.

## Three environment choices

| Choice | Verified contents and resolution | Animation and bats | Free download and license | Fit for this project |
|---|---|---|---|---|
| **A. 0x72 DungeonTileset II** | 16×16 tiles. Official preview shows dark brick walls, tiled floors, and orange wall torches. A separate Halloween pumpkin character is offered. | Animated flames are visible in the official preview; frame count was not established. No bat verified in this pack. | `0x72_DungeonTilesetII_v1.7.zip`, **406 kB**, and `pumpkin_dude.png`, **1.1 kB**, as listed by the publisher. Asset license **CC0 1.0**; attribution expressly optional. Name-your-price download offers a free route. | Strongest immediate castle/Halloween atmosphere. Use a brighter bat silhouette so the dark floor does not conceal the flock. |
| **B. Kenney Tiny Dungeon** | **16×16**, **130 files**. Official sheet visibly contains stone walls and corners, floors, doors, gates/bars, crates/chests, and small fantasy creatures, including a bat-like sprite. | A static creature image is visible; flight or torch animation was **not verified**. Add the separate animated bat/torch if animation is desired. | Free download on the official asset page; **CC0**. Archive byte size not verified. Kenney says attribution is optional. | Clearest friendly, compact visual style. Blue-grey walls and warm floors provide a good starting separation between maze and flyers. |
| **C. Kenney Roguelike/RPG pack** | **16×16**, **1,700 files**. Official sheet includes stone building pieces, floors, doors/windows, fences, furniture and terrain. | Bats and animated torches were **not verified**. Use the separately verified actors below. | Free download on the official asset page; **CC0**. Archive byte size not verified. | Most variety; a quieter, lighter palette. Requires a strict subset to avoid decorative clutter. More selection work than A or B. |

Sources for A: [publisher, license, filenames and listed sizes](https://0x72.itch.io/dungeontileset-ii), [official wall/torch preview](https://img.itch.zone/aW1nLzE1MTg1NTQuZ2lm/original/mc%2F7UB.gif), [publisher download page](https://0x72.itch.io/dungeontileset-ii/purchase).

Sources for B: [publisher and official download entry](https://kenney.nl/assets/tiny-dungeon), [publisher's tile-sheet preview](https://kenney.nl/media/pages/assets/tiny-dungeon/3bb70bd831-1674742409/preview.png), [assembled scene](https://kenney.nl/media/pages/assets/tiny-dungeon/8c4f705db0-1674742412/sample.png).

Sources for C: [publisher and official download entry](https://kenney.nl/assets/roguelike-rpg-pack), [publisher's tile-sheet preview](https://kenney.nl/media/pages/assets/roguelike-rpg-pack/0bbebdc877-1677697409/preview.png).

Kenney's [support page](https://kenney.nl/support) confirms that assets on the asset pages are CC0, commercial use is allowed, and attribution is not required. The paid all-in-one bundle is optional; individual asset pages offer free downloads. The included license should accompany whichever exact files are adopted.

## Verified small animated actors

| Actor | Exact source content | Download/provenance | License |
|---|---|---|---|
| **MoikMellah — Bat (32×32)** | 32×32 bat; **five flight frames**, one upside-down perching frame; grey and brown variants. Artist says it was made for their own project. Side-view silhouette, so it needs a visual trial against the final top-view maze. | [Artist's publication](https://opengameart.org/content/bat-32x32). `bat.32x32.gif` **2.2 Kb** ([file](https://opengameart.org/sites/default/files/bat.32x32.gif)); editable XCF **13.1 Kb**. Figures are the site's listed sizes, not a runtime bundle measurement. | Current artist page explicitly lists **CC0**. Older comments discuss previous license choices; use the current declaration and retain provenance when importing. |
| **XLIVE99 — Animated pixel torch** | **32×32**, **six frames**. Contains a sprite sheet, individual images, Aseprite source, array/hash JSON and normal maps. Preview is an orange/yellow flame with a brown handle. | [Artist's publication](https://opengameart.org/content/animated-pixel-torch). Full `Pixel_Torch.zip` **1.1 Mb**; variant without preview GIFs **6.3 Kb** ([small archive](https://opengameart.org/sites/default/files/Pixel_Torch_Discarded_Gifs_0.zip)). | **CC0** explicitly listed. No separate attribution condition appears on the artist page. |

The [CC0 1.0 deed](https://creativecommons.org/publicdomain/zero/1.0/) permits copying, modification and redistribution, including commercial use, without requesting permission. Credit and source records can live in an asset manifest and documentation; they need not occupy the six playfields. We should preserve creator names and source URLs even where attribution is optional.

## Other packs checked

- [Kenney Roguelike Caves & Dungeons](https://kenney.nl/assets/roguelike-caves-dungeons) is another **CC0**, **520-file** 2D option. Its [official preview](https://kenney.nl/media/pages/assets/roguelike-caves-dungeons/94dc422572-1677694824/preview.png) shows stone passages, gates/bars, cave pieces, and water. The page does not state tile dimensions, so this note does not assign them. It is a useful alternative for a cave/castle hybrid; it does not establish a bat animation.
- [Ansimuz GothicVania Church Pack](https://ansimuz.itch.io/gothicvania-church-pack) has a much stronger gothic side-scrolling look and a free base download. Its page lists 16×16 environment tiles and three animated enemies, but does not list a bat or a clear asset license. It is not selected on the evidence available here. A free price and “royalty-free” sound description do not establish artwork reuse terms.

## Proposed use at six-screen scale

These are implementation recommendations to confirm after discovery:

- Choose **one** environment style. Export only the needed wall, floor, door/exit, torch and bat frames to a small local atlas. No engine or asset-store package is needed just to draw these images.
- Cache each static maze background. Animate bat wings and a few torches over it. Normal maps and complex lighting are unnecessary for this visual goal; a restrained warm glow can sit behind each torch.
- Keep the collision maze independent of art, with visible walls matching its blocked space. Torches should decorate walls rather than introduce hidden obstacles.
- Keep floor detail low and bats clearly brighter or outlined. Test actual six-up views and an expanded view before accepting the palette. Pixel art benefits from crisp sampling; arbitrary fractional scaling and too many tiny details need visual review.
- Bundle selected images and provenance locally. No external image URLs, CDN, account or asset service should be required while teaching.

## Decisions still needed

1. **Style:** A's darker stone dungeon (recommended for the stated castle theme), B's cheerful compact pixel art, or C's lighter RPG castle pieces?
2. **Spooky intensity:** friendly bats/torches/pumpkins (recommended for nine-year-olds), or a darker dungeon mood? Neither choice requires gore or scary enemy art.
3. **Animation:** subtle torch flicker and bat wings (recommended), or static decoration for an even quieter scene?
4. **Maze presentation:** flat overhead geometry with decorative wall faces (recommended for route clarity), or a stronger side-view castle appearance? This should follow the agreed collision/flight model.

No full environment pack has been imported into the repository. Preview content was inspected on the publishers' own pages. Kenney's free-download redirect was blocked by the browser during research, so archive contents, byte sizes and included license files remain to be inspected when a style is selected. No game code was changed or server started.
