#!/usr/bin/env python3
"""Export the tiny CC0 runtime subset from the artists' original downloads.

Downloads are supplied explicitly, never fetched by the classroom application.
See docs/assets/castle.md for publishers and the source archive hashes.
"""

import argparse
import hashlib
import io
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dungeon", type=Path, required=True)
    parser.add_argument("--bat", type=Path, required=True)
    parser.add_argument("--torch", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("web/public/art"))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)

    with ZipFile(args.dungeon) as archive:
        prefix = "0x72_DungeonTilesetII_v1.7/frames/"

        def tile(name):
            return Image.open(io.BytesIO(archive.read(prefix + name + ".png"))).convert("RGBA")

        castle = Image.new("RGBA", (80, 32))
        for x, name in [(0, "floor_1"), (16, "wall_mid"), (32, "wall_top_mid")]:
            castle.alpha_composite(tile(name), (x, 0))
        castle.alpha_composite(tile("doors_leaf_open"), (48, 0))
        castle.save(args.output / "castle.png", optimize=True)

    # The source GIF is a sheet, not a moving GIF: five flight frames then a
    # perch in each row. Remove the artist's solid magenta backing and tint the
    # grey row lavender so small bats stand out against the dark stone floor.
    original = Image.open(args.bat).convert("RGBA")
    bat = original.crop((0, 0, 160, 32))
    data = []
    for r, g, b, a in bat.getdata():
        if r > 240 and b > 240 and g < 20:
            data.append((0, 0, 0, 0))
        elif max(r, g, b) < 45:
            data.append((48, 25, 64, a))
        else:
            level = (r + g + b) / 3
            data.append((int(136 + level * .4), int(87 + level * .38), min(255, int(192 + level * .3)), a))
    bat.putdata(data)
    bat.save(args.output / "bat.png", optimize=True)

    with ZipFile(args.torch) as archive:
        original = Image.open(io.BytesIO(archive.read("Torch/Torch_Sheet.png"))).convert("RGBA")
        torch = Image.new("RGBA", (192, 32))
        for frame in range(6):
            x, y = frame % 3 * 32, frame // 3 * 32
            torch.alpha_composite(original.crop((x, y, x + 32, y + 32)), (frame * 32, 0))
        torch.save(args.output / "torch.png", optimize=True)

    def sha(path):
        return hashlib.sha256(path.read_bytes()).hexdigest()

    manifest = {
        "license": "CC0-1.0",
        "sources": [
            {"creator": "0x72", "page": "https://0x72.itch.io/dungeontileset-ii", "download": "0x72_DungeonTilesetII_v1.7.zip", "sha256": sha(args.dungeon)},
            {"creator": "MoikMellah", "page": "https://opengameart.org/content/bat-32x32", "download": "https://opengameart.org/sites/default/files/bat.32x32.gif", "sha256": sha(args.bat)},
            {"creator": "XLIVE99", "page": "https://opengameart.org/content/animated-pixel-torch", "download": "https://opengameart.org/sites/default/files/Pixel_Torch_Discarded_Gifs_0.zip", "sha256": sha(args.torch)},
        ],
        "runtime_files": [
            {"file": name, "bytes": (args.output / name).stat().st_size, "sha256": sha(args.output / name)}
            for name in ["castle.png", "bat.png", "torch.png"]
        ],
    }
    (args.output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
