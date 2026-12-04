"""The scraper only downloads and parses what may have changed."""
import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

import scrape  # noqa: E402
from make_fixture import build  # noqa: E402

REGULAR = {"id": "11111111-1111-1111-1111-111111111111", "title": "Wendouree - Melbourne (via Ballarat)",
           "url": "https://example.invalid/regular", "temporary": False, "validFrom": "2026-08-23",
           "validTo": None, "sections": ["Ballarat"]}
TEMP = {"id": "22222222-2222-2222-2222-222222222222", "title": "Ballarat temporary timetable",
        "url": "https://example.invalid/temp", "temporary": True, "validFrom": "2026-11-30",
        "validTo": "2026-12-06", "sections": ["Ballarat"]}


class GatedScrape(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.out = Path(self.tmp.name) / "data"
        pdf_path = Path(self.tmp.name) / "f.pdf"
        build(pdf_path)
        self.pdf = pdf_path.read_bytes()
        self.calls = []

    def tearDown(self):
        self.tmp.cleanup()

    def run_scrape(self, listing, files, *args):
        def fake_fetch(url, tries=3):
            self.calls.append(url)
            return files[url]
        buf = io.StringIO()
        with mock.patch.object(scrape, "list_timetables", lambda extra: [dict(e) for e in listing]), \
                mock.patch.object(scrape, "fetch", fake_fetch), \
                mock.patch.object(sys, "argv", ["scrape.py", "--out", str(self.out), *args]), \
                redirect_stdout(buf):
            scrape.main()
        return buf.getvalue()

    def test_skips_unchanged_regular_and_rehashes_temporary(self):
        files = {REGULAR["url"]: self.pdf, TEMP["url"]: self.pdf}
        first = self.run_scrape([REGULAR, TEMP], files)
        self.assertIn("2 downloaded, 2 parsed", first)
        self.assertTrue(first.strip().endswith("changed"))
        index1 = json.loads((self.out / "index.json").read_text())
        self.assertEqual(len(index1["hash"]), 64)

        self.calls.clear()
        second = self.run_scrape([REGULAR, TEMP], files)
        self.assertEqual(self.calls, [TEMP["url"]], "only the temporary timetable is re-checked")
        self.assertIn("1 downloaded, 0 parsed", second)
        self.assertTrue(second.strip().endswith("unchanged"))

        files[TEMP["url"]] = self.pdf + b"\n% re-issued"
        third = self.run_scrape([REGULAR, TEMP], files)
        self.assertIn("1 downloaded, 1 parsed", third)
        self.assertNotEqual(json.loads((self.out / "index.json").read_text())["hash"], index1["hash"])

    def test_removed_timetable_is_dropped_and_full_rechecks(self):
        files = {REGULAR["url"]: self.pdf, TEMP["url"]: self.pdf}
        self.run_scrape([REGULAR, TEMP], files)
        out = self.run_scrape([REGULAR], files)
        self.assertTrue(out.strip().endswith("changed"))
        self.assertFalse((self.out / "timetables" / f"{TEMP['id']}.json").exists())
        self.calls.clear()
        out = self.run_scrape([REGULAR], files, "--full")
        self.assertEqual(self.calls, [REGULAR["url"]])
        self.assertTrue(out.strip().endswith("unchanged"))


if __name__ == "__main__":
    unittest.main()
