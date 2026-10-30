# Bats sheet for printing

The user requested this sheet immediately on 2026-10-30 because the printshop was closing. This explicitly advances paper design ahead of the previously planned teacher trial; it does not approve scanner migration or establish prototype acceptance.

- Print `bats-form-v4.pdf`: one A4 portrait page, black and white, single-sided, **100% / Actual Size**, one sheet per page. Do not use booklet printing, scaling, cropping, or two pages per sheet.
- The six-team row and four three-level rows match the approved prototype choices. Parent pools are best 40 / 20 / 8 out of 80. There are no attempt, group, or result-history fields.
- This sheet can be used immediately with manual entry of the four choices. **Camera recognition for this new layout is not integrated yet.** The existing two-choice forms, runtime geometry and model weights are unchanged.
- The QR identifies a distinct template, `DB2|E4|A4P|1`. `bats-form-v4.geometry.json` records exact top-left millimetre coordinates for later synthetic generation and scanner adaptation; it is not an enabled runtime contract.
- The small bat is an original vector drawing. Cyrillic Arial fonts are embedded; no image or network resources are needed for printing.

Rebuild with Python, `reportlab` and `qrcode`:

```sh
python3 tools/generate_bats_form.py
```

On macOS the generator uses installed Arial fonts. Linux can use DejaVu Sans; pass `--font-dir` if necessary. The checked PDF was rendered with Poppler and visually inspected. It is one unencrypted A4 page, approximately 79 kB, with selectable Russian text and 18 empty choice boxes (six teams and twelve settings). The original supplied PDFs were not overwritten.
