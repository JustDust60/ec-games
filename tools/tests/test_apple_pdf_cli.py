"""Apple-scan input behavior through the public native scanner CLI."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from pdf_fixtures import generate, LIFE, BATS, DENSE_LIFE


@unittest.skipUnless(sys.platform == 'darwin', 'Native PDF input uses macOS CoreGraphics')
class ApplePdfInput(unittest.TestCase):
    def test_one_page_life_pdf_reads_the_known_asymmetric_sheet(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        if not scanner:
            self.skipTest('Set DB2_TEST_SCANNER to the actual native CLI')
        with tempfile.TemporaryDirectory() as folder:
            generate(folder)
            result = subprocess.run([scanner, '--image', str(Path(folder)/'life.pdf')], text=True, capture_output=True)
            self.assertEqual(result.returncode, 0, result.stdout+result.stderr)
            read = json.loads(result.stdout)
            self.assertEqual(read['draft']['team'], LIFE['team'])
            self.assertEqual(sorted(read['draft']['cells']), sorted(LIFE['cells']))
            self.assertEqual(read['draft']['warnings'], [])
            self.assertEqual(read['draft']['unresolved_fields'], [])
            self.assertTrue(read['stats']['model_available'])
            self.assertEqual(read['stats']['model_sha256'], 'f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61')


    def test_rotated_cropped_and_four_choice_bats_pdfs_preserve_all_fields(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        if not scanner:
            self.skipTest('Set DB2_TEST_SCANNER to the actual native CLI')
        with tempfile.TemporaryDirectory() as folder:
            generate(folder)
            for name, expected in [('life-rotated.pdf', LIFE), ('life-cropped.pdf', LIFE), ('bats.pdf', BATS)]:
                with self.subTest(name=name):
                    result = subprocess.run([scanner, '--image', str(Path(folder)/name)], text=True, capture_output=True)
                    self.assertEqual(result.returncode, 0, result.stdout+result.stderr)
                    draft = json.loads(result.stdout)['draft']
                    for field, value in expected.items():
                        self.assertEqual(sorted(draft[field]) if field == 'cells' else draft[field], sorted(value) if field == 'cells' else value)
                    self.assertEqual(draft['warnings'], [])
                    self.assertEqual(draft['unresolved_fields'], [])

    def test_unusable_pdfs_are_rejected_without_a_guessed_page_or_draft(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        if not scanner:
            self.skipTest('Set DB2_TEST_SCANNER to the actual native CLI')
        with tempfile.TemporaryDirectory() as folder:
            generate(folder)
            too_large = Path(folder)/'too-large.pdf'
            too_large.write_bytes(b'%PDF-1.4\n'+b' '* (15*1024*1024))
            for name, code in [('multiple.pdf', 'pdf_pages'), ('empty.pdf', 'pdf_decode'),
                               ('invalid.pdf', 'pdf_decode'), ('locked.pdf', 'pdf_locked'),
                               ('oversized.pdf', 'pdf_bounds'), ('too-large.pdf', 'invalid_upload')]:
                with self.subTest(name=name):
                    result = subprocess.run([scanner, '--image', str(Path(folder)/name)], text=True, capture_output=True)
                    self.assertNotEqual(result.returncode, 0, result.stdout+result.stderr)
                    read = json.loads(result.stdout)
                    self.assertNotIn('draft', read)
                    self.assertEqual(read['error']['code'], code)

    def test_clear_thirteen_and_full_grid_images_have_no_obsolete_count_warning(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        if not scanner:
            self.skipTest('Set DB2_TEST_SCANNER to the actual native CLI')
        with tempfile.TemporaryDirectory() as folder:
            generate(folder)
            cases = [('life-thirteen.png', DENSE_LIFE['cells']),
                     ('life-full.png', [[x, y] for y in range(8) for x in range(8)])]
            for name, cells in cases:
                with self.subTest(name=name):
                    result = subprocess.run([scanner, '--image', str(Path(folder)/name)], text=True, capture_output=True)
                    self.assertEqual(result.returncode, 0, result.stdout+result.stderr)
                    draft = json.loads(result.stdout)['draft']
                    self.assertEqual(draft['team'], 2)
                    self.assertEqual(sorted(draft['cells']), sorted(cells))
                    self.assertEqual(draft['warnings'], [])
                    self.assertEqual(draft['unresolved_fields'], [])


    def test_supplied_development_heic_still_reads_exactly(self):
        scanner = os.environ.get('DB2_TEST_SCANNER')
        photo = os.environ.get('DB2_REAL_PHOTO')
        if not scanner or not photo:
            self.skipTest('Supply the private development photo and actual native CLI')
        result = subprocess.run([scanner, '--image', photo], text=True, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stdout+result.stderr)
        draft = json.loads(result.stdout)['draft']
        self.assertEqual(draft['team'], 1)
        self.assertEqual(draft['cells'], [[2, 2], [5, 2], [1, 3], [1, 4], [5, 4], [1, 5], [2, 5], [3, 5], [4, 5]])
        self.assertEqual(draft['warnings'], [])
        self.assertEqual(draft['unresolved_fields'], [])


if __name__ == '__main__':
    unittest.main()
