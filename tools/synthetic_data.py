#!/usr/bin/env python3
"""Generate reproducible DB-2 whole-sheet and field-crop datasets locally."""
import argparse
import hashlib
import json
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import qrcode


ROOT = Path(__file__).resolve().parents[1]
GEOMETRY = json.loads((ROOT / "assets/form-geometry.json").read_text())
SCALE = 4
SIZE = (840, 1188)
STYLES = {"train": ["fill", "cross", "tick", "scribble"],
          "validation": ["pencil", "outline"], "test": ["faint", "eraser"]}
GLIDER = [[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]]


def field_definitions(template, include_obsolete=False):
    fields = []
    for name, specification in GEOMETRY["templates"][template]["fields"].items():
        if name == "attempt" and not include_obsolete:
            continue
        if specification["kind"] == "single_choice":
            for choice in specification["choices"]:
                fields.append({"field": name, "value": choice["value"], "bbox_mm": choice["bbox_mm"]})
        else:
            x, y, _, _ = specification["bbox_mm"]
            step = specification["cell_mm"]
            for row in range(8):
                for column in range(8):
                    fields.append({"field": "cells", "value": [column, row],
                                   "coordinate": f"{chr(65 + row)}{column + 1}",
                                   "bbox_mm": [x + column * step, y + row * step, step, step]})
    return fields


def box_pixels(box):
    x, y, width, height = box
    return (round(x * SCALE), round(y * SCALE), round((x + width) * SCALE), round((y + height) * SCALE))


def blank_form(template, forms_dir=None):
    if forms_dir:
        filename = "01_Жизнь_бланк_на_каждый_запуск.pdf" if template == "DB2-L" else "02_Мыши_бланк_на_каждый_запуск.pdf"
        with tempfile.TemporaryDirectory() as folder:
            prefix = str(Path(folder) / "page")
            subprocess.run(["pdftoppm", "-f", "1", "-singlefile", "-scale-to-x", "840", "-scale-to-y", "1188",
                            "-png", str(Path(forms_dir) / filename), prefix], check=True, capture_output=True)
            return Image.open(prefix + ".png").convert("L").resize(SIZE)
    image = Image.new("L", SIZE, 255)
    draw = ImageDraw.Draw(image)
    for marker in GEOMETRY["templates"][template]["registration_markers"]:
        x, y = marker["center_mm"]
        for half, color in [(3, 0), (2, 255), (1, 0)]:
            draw.rectangle(box_pixels([x - half, y - half, 2 * half, 2 * half]), fill=color)
    for field in field_definitions(template, include_obsolete=True):
        draw.rectangle(box_pixels(field["bbox_mm"]), outline=0, width=2)
    replace_qr(image, GEOMETRY["templates"][template]["qr_payload"])
    return image


def replace_qr(image, payload):
    rectangle = box_pixels([173, 17, 25, 25])
    ImageDraw.Draw(image).rectangle(rectangle, fill=255)
    if payload:
        qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=4, border=4)
        qr.add_data(payload)
        qr.make(fit=True)
        code = qr.make_image(fill_color="black", back_color="white").convert("L")
        code = code.resize((rectangle[2] - rectangle[0], rectangle[3] - rectangle[1]), Image.Resampling.NEAREST)
        image.paste(code, rectangle[:2])


def mark(image, box, style, rng):
    left, top, right, bottom = box_pixels(box)
    margin = max(4, round((right - left) * 0.20))
    left += margin; right -= margin; top += margin; bottom -= margin
    color = {"pencil": 115, "faint": 175, "eraser": 218}.get(style, rng.randint(0, 45))
    width = max(2, round((right - left) * 0.10))
    draw = ImageDraw.Draw(image)
    if style == "fill":
        draw.rounded_rectangle([left, top, right, bottom], radius=2, fill=color)
    elif style in ["cross", "pencil", "faint", "eraser"]:
        draw.line([(left, top), (right, bottom)], fill=color, width=width)
        draw.line([(left, bottom), (right, top)], fill=color, width=width)
    elif style == "tick":
        draw.line([(left, (top + bottom) // 2), ((left + right) // 2, bottom), (right, top)], fill=color, width=width)
    elif style == "outline":
        draw.ellipse([left, top, right, bottom], outline=color, width=width)
    else:
        points = [(rng.randint(left, right), rng.randint(top, bottom)) for _ in range(18)]
        draw.line(points, fill=color, width=width)


def crop_field(image, box):
    x, y, width, height = box
    padding = 0.15
    return image.crop(box_pixels([x - width * padding, y - height * padding,
                                 width * (1 + 2 * padding), height * (1 + 2 * padding)]))


def photometric(image, rng, augment):
    if not augment:
        return image
    values = np.asarray(image).astype(np.float32)
    xx = np.linspace(0, 1, image.width)[None, :]
    yy = np.linspace(0, 1, image.height)[:, None]
    gradient = 1 - rng.uniform(0.02, 0.22) * xx - rng.uniform(0.02, 0.15) * yy
    if rng.random() < .6:
        center = rng.uniform(.1, .9)
        gradient -= rng.uniform(.02, .16) * np.exp(-((xx - center) ** 2) / .04)
    noise = np.random.default_rng(rng.getrandbits(64)).normal(0, rng.uniform(.3, 2), values.shape)
    values = np.clip(values * gradient + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(values).filter(ImageFilter.GaussianBlur(rng.uniform(0, .5)))


def perspective(image, rng, augment, rotation):
    if not augment:
        photo = image
        corners = [[0, 0], [840, 0], [840, 1188], [0, 1188]]
    else:
        width, height = 1020, 1380
        corners = [[rng.randint(50, 110), rng.randint(50, 110)],
                   [rng.randint(890, 970), rng.randint(30, 110)],
                   [rng.randint(900, 980), rng.randint(1250, 1340)],
                   [rng.randint(30, 110), rng.randint(1260, 1340)]]
        # Pillow maps output points back to input points.
        destination = np.asarray(corners, dtype=float)
        source = np.asarray([[0, 0], [840, 0], [840, 1188], [0, 1188]], dtype=float)
        rows, answers = [], []
        for (x, y), (u, v) in zip(destination, source):
            rows += [[x,y,1,0,0,0,-u*x,-u*y], [0,0,0,x,y,1,-v*x,-v*y]]
            answers += [u, v]
        coefficients = np.linalg.solve(np.asarray(rows), np.asarray(answers))
        photo = image.transform((width, height), Image.Transform.PERSPECTIVE, coefficients,
                                Image.Resampling.BILINEAR, fillcolor=rng.randint(100, 190))
    if rotation:
        photo = photo.rotate(-rotation, expand=True)
    return photo, corners


def submission_for(rng, fixture):
    if fixture in ["life-glider", "missing-team", "multiple-team", "unknown-qr", "missing-qr", "faint"]:
        return {"team": 3, "game": "life", "life_mode": "finite", "cells": GLIDER,
                "mutation": None, "selection": None}
    if fixture == "bats":
        return {"team": 4, "game": "bats", "life_mode": "finite", "cells": [], "mutation": 2, "selection": 1}
    game = rng.choice(["life", "bats"])
    return {"team": rng.randint(1,6), "game": game, "life_mode": "finite",
            "cells": rng.sample([[x,y] for y in range(8) for x in range(8)], rng.randint(1,12)) if game == "life" else [],
            "mutation": rng.randint(1,3) if game == "bats" else None,
            "selection": rng.randint(1,3) if game == "bats" else None}


def generate(args):
    output = Path(args.output); output.mkdir(parents=True, exist_ok=True)
    rng = random.Random(args.seed)
    samples = []
    blanks = {t: blank_form(t, args.forms_dir) for t in ["DB2-L", "DB2-E"]}
    for index in range(args.count):
        base_id = f"base-{args.seed}-{index:06d}"
        split = "train" if index % 10 < 7 else "validation" if index % 10 < 9 else "test"
        style = args.style or ("faint" if args.fixture == "faint" else rng.choice(STYLES[split]))
        submission = submission_for(rng, args.fixture)
        template = "DB2-L" if submission["game"] == "life" else "DB2-E"
        page = blanks[template].copy()
        if args.fixture == "unknown-qr": replace_qr(page, "DB3|L|A4P")
        if args.fixture == "missing-qr": replace_qr(page, None)
        fields = []
        for definition in field_definitions(template):
            field, value = definition["field"], definition["value"]
            marked = value in submission["cells"] if field == "cells" else value == submission[field]
            if args.fixture == "missing-team" and field == "team": marked = False
            if args.fixture == "multiple-team" and field == "team" and value == 4: marked = True
            if marked: mark(page, definition["bbox_mm"], style, rng)
            fields.append({**definition, "marked": marked, "ambiguous": marked and style == "eraser", "split": split})
        # These boxes are still printed, but no longer describe a submission.
        # Use an independent RNG so changing nuisance marks cannot change the
        # actual input, its labeled crops, or later examples' split assignment.
        nuisance = random.Random(f"db2-attempts:{args.seed}:{index}")
        choices = GEOMETRY["templates"][template]["fields"]["attempt"]["choices"]
        if args.attempt_marks == "single":
            selected = [nuisance.choice(choices)]
        elif args.attempt_marks == "multiple":
            selected = choices
        elif args.attempt_marks == "random":
            selected = [choice for choice in choices if nuisance.getrandbits(1)]
        else:
            selected = []
        for choice in selected:
            mark(page, choice["bbox_mm"], style, nuisance)
        for variant in range(args.variants):
            sample_id = f"{base_id}-v{variant}"
            directory = output / split / sample_id; directory.mkdir(parents=True, exist_ok=True)
            canonical = photometric(page, rng, not args.no_augment)
            crop_entries = []
            for position, definition in enumerate(fields):
                crop = crop_field(canonical, definition["bbox_mm"]).resize((64,64), Image.Resampling.BILINEAR)
                crop_path = directory / f"field-{position:02d}.png"
                crop.save(crop_path)
                crop_entries.append({**definition, "image": str(crop_path.relative_to(output))})
            rotation = args.rotation if args.rotation is not None else (rng.choice([0,0,0,90,180,270]) if not args.no_augment else 0)
            photo, corners = perspective(canonical, rng, not args.no_augment, rotation)
            photo_path = directory / "sheet.png"
            photo.save(photo_path)
            sample = {"id": sample_id, "base_id": base_id, "split": split, "style": style,
                      "template": template, "rotation": rotation, "image": str(photo_path.relative_to(output)),
                      "image_sha256": hashlib.sha256(photo_path.read_bytes()).hexdigest(),
                      "submission": submission, "fields": crop_entries, "page_quad_before_rotation": corners,
                      "expected_validation": "needs_edit" if args.fixture in ["missing-team","multiple-team","unknown-qr","missing-qr"] or style == "eraser" else "valid"}
            samples.append(sample)
    manifest = {"version": 2, "generator": "db2-synthetic-v2", "seed": args.seed,
                "actual_printed_forms": bool(args.forms_dir), "style_families": STYLES,
                "samples": samples}
    (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"samples":len(samples), "output":str(output), "manifest":"manifest.json"}))


def validate(args):
    path = Path(args.manifest).resolve()
    root = path.parent
    manifest = json.loads(path.read_text())
    version = manifest.get("version", 1)
    if version not in [1, 2]:
        raise ValueError(f"Unsupported manifest version: {version}")
    groups = {}
    count = 0
    for sample in manifest["samples"]:
        split = sample["split"]
        if split not in STYLES:
            raise ValueError(f"Unknown split: {split}")
        previous = groups.setdefault(sample["base_id"], split)
        if previous != split:
            raise ValueError(f"Base example leaks across splits: {sample['base_id']}")
        for item in [sample, *sample["fields"]]:
            if item["split"] != split:
                raise ValueError(f"Crop split disagrees with sheet split: {sample['id']}")
            image = (root / item["image"]).resolve()
            if not image.is_relative_to(root) or not image.is_file():
                raise ValueError(f"Missing/unsafe image path: {item['image']}")
            count += 1
        expected_count = ({"DB2-L": 73, "DB2-E": 14} if version == 1 else {"DB2-L": 70, "DB2-E": 12})[sample["template"]]
        if len(sample["fields"]) != expected_count:
            raise ValueError(f"Wrong field count: {sample['id']}")
    print(json.dumps({"valid": True, "samples": len(manifest["samples"]), "images": count, "base_groups": len(groups)}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    command = sub.add_parser("generate")
    command.add_argument("--output", required=True)
    command.add_argument("--count", type=int, default=100)
    command.add_argument("--variants", type=int, default=1)
    command.add_argument("--seed", type=int, default=314159)
    command.add_argument("--fixture", choices=["life-glider","bats","missing-team","multiple-team","unknown-qr","missing-qr","faint"])
    command.add_argument("--forms-dir", help="render the unchanged real PDFs; omit for procedural plumbing fixtures")
    command.add_argument("--style", choices=sum(STYLES.values(), []))
    command.add_argument("--rotation", type=int, choices=[0,90,180,270])
    command.add_argument("--no-augment", action="store_true")
    command.add_argument("--attempt-marks", choices=["blank", "single", "multiple", "random"], default="random",
                         help="independent nuisance marks in obsolete printed attempt boxes (never labels)")
    check = sub.add_parser("validate")
    check.add_argument("--manifest", required=True)
    args = parser.parse_args()
    try:
        if args.command == "generate":
            if not 1 <= args.count <= 100000 or not 1 <= args.variants <= 50:
                parser.error("count must be 1..100000 and variants 1..50")
            generate(args)
        else:
            validate(args)
    except (ValueError, KeyError, OSError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__": raise SystemExit(main())
