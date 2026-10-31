"""Deterministic raster-PDF fixtures; no application decoder is imported."""
import argparse
import ctypes as c
import sys
import json
from pathlib import Path
import random
import zlib

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from synthetic_data import blank_form, field_definitions, mark

LIFE = {'team': 3, 'cells': [[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]]}
DENSE_LIFE = {'team': 2, 'cells': [[x, 0] for x in range(8)] + [[x, 1] for x in range(5)]}
BATS = {'team': 5, 'mutation': 1, 'selection': 3, 'echo': 2, 'pace': 1}


def sheet(template, selected):
    page = blank_form(template)
    for field in field_definitions(template):
        yes = field['value'] in selected['cells'] if field['field'] == 'cells' else selected.get(field['field']) == field['value']
        if yes:
            mark(page, field['bbox_mm'], 'fill', random.Random(81))
    return page.convert('RGB')


def raster_pdf(image, rotation=0, pages=1, bounds=(0, 0, 420, 594), crop=None):
    width, height = image.size
    compressed = zlib.compress(image.tobytes())
    page_ids = [3 + i for i in range(pages)]
    image_id = 3 + pages
    content_id = image_id + 1
    box = ' '.join(str(value) for value in bounds)
    x, y, right, top = crop or bounds
    instructions = f'q {right-x} 0 0 {top-y} {x} {y} cm /Sheet Do Q'.encode()
    objects = [b'<< /Type /Catalog /Pages 2 0 R >>',
               f"<< /Type /Pages /Count {pages} /Kids [{' '.join(f'{i} 0 R' for i in page_ids)}] >>".encode()]
    for _ in page_ids:
        crop_entry = '' if crop is None else f" /CropBox [{' '.join(map(str, crop))}]"
        objects.append(f'<< /Type /Page /Parent 2 0 R /MediaBox [{box}]{crop_entry} /Rotate {rotation} /Resources << /XObject << /Sheet {image_id} 0 R >> >> /Contents {content_id} 0 R >>'.encode())
    objects.append(f'<< /Type /XObject /Subtype /Image /Width {width} /Height {height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length {len(compressed)} >>\nstream\n'.encode()+compressed+b'\nendstream')
    objects.append(f'<< /Length {len(instructions)} >>\nstream\n'.encode()+instructions+b'\nendstream')
    output = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'); offsets = [0]
    for i, obj in enumerate(objects, 1):
        offsets.append(len(output)); output.extend(f'{i} 0 obj\n'.encode()+obj+b'\nendobj\n')
    start = len(output); output.extend(f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode())
    for offset in offsets[1:]:
        output.extend(f'{offset:010d} 00000 n \n'.encode())
    output.extend(f'trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{start}\n%%EOF\n'.encode())
    return bytes(output)



def locked_pdf(path):
    """Ask the OS PDF writer to make a genuine password-protected test file."""
    if sys.platform != 'darwin':
        return
    cf = c.CDLL('/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation')
    cg = c.CDLL('/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics')
    class Point(c.Structure):
        _fields_ = [('x', c.c_double), ('y', c.c_double)]
    class Size(c.Structure):
        _fields_ = [('width', c.c_double), ('height', c.c_double)]
    class Rect(c.Structure):
        _fields_ = [('origin', Point), ('size', Size)]
    cf.CFURLCreateFromFileSystemRepresentation.argtypes = [c.c_void_p, c.c_char_p, c.c_long, c.c_bool]
    cf.CFURLCreateFromFileSystemRepresentation.restype = c.c_void_p
    cf.CFStringCreateWithCString.argtypes = [c.c_void_p, c.c_char_p, c.c_uint32]
    cf.CFStringCreateWithCString.restype = c.c_void_p
    cf.CFDictionaryCreate.argtypes = [c.c_void_p, c.POINTER(c.c_void_p), c.POINTER(c.c_void_p), c.c_long, c.c_void_p, c.c_void_p]
    cf.CFDictionaryCreate.restype = c.c_void_p
    cf.CFRelease.argtypes = [c.c_void_p]
    cg.CGPDFContextCreateWithURL.argtypes = [c.c_void_p, c.POINTER(Rect), c.c_void_p]
    cg.CGPDFContextCreateWithURL.restype = c.c_void_p
    for name in ['CGPDFContextEndPage', 'CGPDFContextClose', 'CGContextRelease']:
        getattr(cg, name).argtypes = [c.c_void_p]
    cg.CGPDFContextBeginPage.argtypes = [c.c_void_p, c.c_void_p]
    password = cf.CFStringCreateWithCString(None, b'fixture-only-secret', 0x08000100)
    keys = (c.c_void_p*2)(c.c_void_p.in_dll(cg, 'kCGPDFContextUserPassword').value,
                          c.c_void_p.in_dll(cg, 'kCGPDFContextOwnerPassword').value)
    values = (c.c_void_p*2)(password, password)
    properties = cf.CFDictionaryCreate(None, keys, values, 2,
        c.addressof(c.c_byte.in_dll(cf, 'kCFTypeDictionaryKeyCallBacks')),
        c.addressof(c.c_byte.in_dll(cf, 'kCFTypeDictionaryValueCallBacks')))
    encoded = str(Path(path).resolve()).encode()
    url = cf.CFURLCreateFromFileSystemRepresentation(None, encoded, len(encoded), False)
    rectangle = Rect(Point(0, 0), Size(420, 594))
    context = cg.CGPDFContextCreateWithURL(url, c.byref(rectangle), properties)
    if not context:
        raise RuntimeError('OS fixture writer could not create password-protected PDF')
    try:
        cg.CGPDFContextBeginPage(context, None)
        cg.CGPDFContextEndPage(context)
        cg.CGPDFContextClose(context)
    finally:
        cg.CGContextRelease(context)
        for value in [url, properties, password]:
            cf.CFRelease(value)


def generate(folder):
    folder = Path(folder); folder.mkdir(parents=True, exist_ok=True)
    life = sheet('DB2-L', LIFE); bats = sheet('DB2-E4', BATS)
    life.save(folder/'life.png')
    sheet('DB2-L', DENSE_LIFE).save(folder/'life-thirteen.png')
    full = sheet('DB2-L', {'team': 2, 'cells': [[x, y] for y in range(8) for x in range(8)]})
    full.save(folder/'life-full.png')
    (folder/'life-full.pdf').write_bytes(raster_pdf(full))
    (folder/'life.pdf').write_bytes(raster_pdf(life))
    (folder/'life-rotated.pdf').write_bytes(raster_pdf(life, rotation=90))
    (folder/'life-cropped.pdf').write_bytes(raster_pdf(life, bounds=(0, 0, 460, 634), crop=(20, 20, 440, 614)))
    (folder/'bats.pdf').write_bytes(raster_pdf(bats))
    (folder/'multiple.pdf').write_bytes(raster_pdf(life, pages=2))
    (folder/'empty.pdf').write_bytes(raster_pdf(life, pages=0))
    (folder/'oversized.pdf').write_bytes(raster_pdf(life, bounds=(0, 0, 21000, 21000)))
    locked_pdf(folder/'locked.pdf')
    (folder/'invalid.pdf').write_bytes(b'%PDF-1.7\nnot a PDF document\n')
    return {'life': LIFE, 'bats': BATS}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('output')
    print(json.dumps(generate(parser.parse_args().output)))
