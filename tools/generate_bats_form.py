#!/usr/bin/env python3
"""Generate the revision-4 A4 bats sheet and its future scanner geometry.

Requires reportlab and qrcode. This does not modify the runtime scanner,
legacy forms, or model weights. All geometry coordinates use top-left mm.
"""

import argparse
import json
from pathlib import Path

import qrcode
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas


ROOT = Path(__file__).resolve().parents[1]
TEMPLATE = "DB2-E4"
PAYLOAD = "DB2|E4|A4P|1"
FIELDS = [
    ("mutation", "Изменения", "Как сильно меняются правила полёта.",
     ["Мягкие", "Средние", "Смелые"]),
    ("selection", "Родители", "Сколько лучших мышей станут родителями.",
     ["Много: 40", "Средне: 20", "Мало: 8"]),
    ("echo", "Эхо", "Дальше слышно. Быстрее растёт голод.",
     ["Близко", "Средне", "Далеко"]),
    ("pace", "Темп", "Быстрый полёт тратит больше сил. Повороты реже.",
     ["Медленно", "Обычно", "Быстро"]),
]


def register_fonts(font_dir):
    candidates = [font_dir] if font_dir else [
        Path("/System/Library/Fonts/Supplemental"),
        Path("/usr/share/fonts/truetype/dejavu"),
    ]
    for directory in candidates:
        directory = Path(directory)
        for regular, bold in [("Arial.ttf", "Arial Bold.ttf"),
                              ("DejaVuSans.ttf", "DejaVuSans-Bold.ttf")]:
            if (directory / regular).exists() and (directory / bold).exists():
                pdfmetrics.registerFont(TTFont("Form", str(directory / regular)))
                pdfmetrics.registerFont(TTFont("FormBold", str(directory / bold)))
                return
    raise SystemExit("No Cyrillic font found; pass --font-dir with Arial or DejaVu Sans.")


def generate(destination, font_dir=None):
    register_fonts(font_dir)
    destination.parent.mkdir(parents=True, exist_ok=True)
    page = canvas.Canvas(str(destination), pagesize=A4, pageCompression=1,
                         invariant=1)
    page.setTitle("Летучие мыши - бланк с четырьмя настройками")
    page.setAuthor("ec-games")
    width, height = A4

    def text(x, y, value, size=12, bold=False, align="left", gray=0):
        page.setFillGray(gray)
        page.setFont("FormBold" if bold else "Form", size)
        operation = {"left": page.drawString, "center": page.drawCentredString,
                     "right": page.drawRightString}[align]
        operation(x * mm, height - y * mm, value)

    def rectangle(x, y, w, h, stroke=1, fill=0, radius=0):
        if radius:
            page.roundRect(x * mm, height - (y + h) * mm, w * mm, h * mm,
                           radius * mm, stroke=stroke, fill=fill)
        else:
            page.rect(x * mm, height - (y + h) * mm, w * mm, h * mm,
                      stroke=stroke, fill=fill)

    def line(x1, y1, x2, y2):
        page.line(x1 * mm, height - y1 * mm, x2 * mm, height - y2 * mm)

    # Keep all anchors outside writing areas; preserve the original A4 footprint.
    markers = []
    for x, y in [(10, 10), (200, 10), (200, 287), (10, 287)]:
        page.setFillColor(colors.black)
        rectangle(x - 3, y - 3, 6, 6, stroke=0, fill=1)
        page.setFillColor(colors.white)
        rectangle(x - 1.5, y - 1.5, 3, 3, stroke=0, fill=1)
        page.setFillColor(colors.black)
        rectangle(x - .6, y - .6, 1.2, 1.2, stroke=0, fill=1)
        markers.append({"center_mm": [x, y], "outer_size_mm": 6,
                        "white_inner_mm": 3, "black_center_mm": 1.2})

    # A versioned QR must never masquerade as the legacy two-choice template.
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M,
                       box_size=1, border=4)
    qr.add_data(PAYLOAD)
    qr.make(fit=True)
    matrix = qr.get_matrix()
    unit = 25 / len(matrix)
    page.setFillColor(colors.black)
    for row, values in enumerate(matrix):
        for column, black in enumerate(values):
            if black:
                rectangle(173 + column * unit, 17 + row * unit,
                          unit, unit, stroke=0, fill=1)

    text(20, 27, "ЛЕТУЧИЕ МЫШИ", size=23, bold=True)
    text(20, 37, "Помоги мышам найти выход из замка.", size=12)

    # Original vector ornament, with no external asset/license dependency.
    bat = page.beginPath()
    outline = [(137, 25), (143, 28), (148, 24), (150, 27), (152, 24),
               (157, 28), (163, 25), (160, 33), (157, 31), (155, 35),
               (152, 33), (150, 37), (148, 33), (145, 35), (143, 31),
               (140, 33)]
    bat.moveTo(outline[0][0] * mm, height - outline[0][1] * mm)
    for x, y in outline[1:]:
        bat.lineTo(x * mm, height - y * mm)
    bat.close()
    page.drawPath(bat, stroke=0, fill=1)
    page.setStrokeGray(0)
    page.setLineWidth(.7)
    line(20, 46, 190, 46)

    geometry = {
        "version": TEMPLATE,
        "page_mm": [210, 297],
        "coordinate_origin": "top-left",
        "qr_payload": PAYLOAD,
        "qr_bbox_mm": [173, 17, 25, 25],
        "registration_markers": markers,
        "scanner_status": "not_integrated",
        "fields": {},
    }

    def option_box(x, y):
        page.setStrokeGray(0)
        page.setLineWidth(1.1)
        rectangle(x, y, 8, 8)
        return [x, y, 8, 8]

    text(20, 63, "Команда", size=15, bold=True)
    team_choices = []
    for value in range(1, 7):
        x = 68 + (value - 1) * 21
        text(x + 4, 53, str(value), size=12, bold=True, align="center")
        team_choices.append({"value": value, "bbox_mm": option_box(x, 57)})
    geometry["fields"]["team"] = {"kind": "single_choice", "choices": team_choices}
    text(20, 77, "Закрась один квадрат в каждой строке.", size=12, bold=True)

    for index, (key, heading, description, labels) in enumerate(FIELDS):
        top = 83 + 45 * index
        page.setStrokeGray(.68)
        page.setLineWidth(.55)
        rectangle(20, top, 170, 41, radius=2.2)
        text(26, top + 8, heading, size=16, bold=True)
        text(26, top + 15, description, size=11)
        choices = []
        for value, (x, label) in enumerate(zip([52, 105, 158], labels), start=1):
            text(x, top + 25, label, size=13, bold=True, align="center")
            choices.append({"value": value, "label": label,
                            "bbox_mm": option_box(x - 4, top + 29)})
        geometry["fields"][key] = {"kind": "single_choice", "label": heading,
                                   "choices": choices}

    text(105, 270, "Цель: как можно больше мышей у выхода.", size=12,
         bold=True, align="center")
    text(105, 277, "Выбери настройки и отдай бланк учителю.", size=11,
         align="center")
    text(20, 288, TEMPLATE + " / 1", size=8, gray=.35)
    text(190, 288, "А4 • Лист целиком", size=8, align="right", gray=.35)
    page.showPage()
    page.save()
    manifest = destination.with_suffix(".geometry.json")
    manifest.write_text(json.dumps(geometry, ensure_ascii=False, indent=2) + "\n",
                        encoding="utf-8")
    print(destination)
    print(manifest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path,
                        default=ROOT / "output/pdf/bats-form-v4.pdf")
    parser.add_argument("--font-dir", type=Path)
    arguments = parser.parse_args()
    generate(arguments.output, arguments.font_dir)
