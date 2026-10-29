# Offline castle art

The game bundles three small PNG sheets in `web/public/art`. No publisher URL is used at runtime. All selected artwork is **CC0 1.0**; the legal text ships alongside it. Publisher declarations were checked on 2026-10-29. Attribution is optional under CC0; this document preserves the creators and source history.

| Runtime sheet | Creator and original publication | Source used | Export |
|---|---|---|---|
| `castle.png` | [0x72 — DungeonTileset II](https://0x72.itch.io/dungeontileset-ii) | Publisher's free `0x72_DungeonTilesetII_v1.7.zip` (416,379 bytes) | Unmodified `floor_1`, `wall_mid`, `wall_top_mid`, and `doors_leaf_open` frames arranged into an 80×32 atlas. |
| `bat.png` | [MoikMellah — Bat (32×32)](https://opengameart.org/content/bat-32x32) | [Artist's GIF sprite sheet](https://opengameart.org/sites/default/files/bat.32x32.gif) | First five grey flight frames; omit perch/brown row, remove solid magenta backing, tint grey levels lavender for visibility. Five 32×32 frames in a row. |
| `torch.png` | [XLIVE99 — Animated pixel torch](https://opengameart.org/content/animated-pixel-torch) | [Artist's smaller ZIP without preview GIFs](https://opengameart.org/sites/default/files/Pixel_Torch_Discarded_Gifs_0.zip) | Six unmodified 32×32 frames from `Torch/Torch_Sheet.png`, rearranged into one row. |

The 0x72 page distinguishes an MIT **code** license from the CC0 **asset** license. This project imports only artwork. The bat's current author declaration is CC0; the author also explicitly confirms the change in the historical comments. The torch's author declares CC0. These are generic fantasy assets, with no official Dungeons & Dragons artwork.

The PNGs total **2,458 bytes**. The provenance manifest and full CC0 legal text bring the art directory to **10,792 bytes**. Exact source and exported-file SHA-256 hashes are recorded in `web/public/art/manifest.json`.

## Reproduce the exports

Use Python with Pillow, then supply the artists' original downloaded files:

```sh
python3 tools/extract_castle_art.py \
  --dungeon /path/to/0x72_DungeonTilesetII_v1.7.zip \
  --bat /path/to/bat.32x32.gif \
  --torch /path/to/Pixel_Torch_Discarded_Gifs_0.zip
```

This is an offline asset preparation tool. It writes only the selected sheets and manifest; it does not download packages, start the app, or alter the legal text. Original archives and publisher HTML are not shipped.

## Rendering decisions

The renderer caches one static background per visible canvas and invalidates it for a resize, changed course, or newly decoded artwork. Walls come directly from the replay course rectangles. The boundary decoration stays outside the playable rectangle. Torches sit on walls or at the boundary and do not introduce collisions. A golden open door marks the exit. The lavender bats and warm flames provide the strongest colors; the floor is deliberately subdued. Normal play shows one leader trail instead of a dense bundle of trajectories. Parent highlights remain available in the explanatory demo.

Bat wings use five 85 ms phases; torch flames use six 100 ms phases, offset across actors. Animating the sprites does not alter trajectories or collision detection. The sprite wings are illustrative: physics still use the actual trajectory point, which can be smaller than the wing span.
