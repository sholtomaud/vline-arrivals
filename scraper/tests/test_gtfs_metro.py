import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from datetime import date
from pathlib import Path
from unittest import mock

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

import gtfs
import scrape
from make_gtfs_metro import build_gtfs_metro_zip

START, END = date(2026, 11, 29), date(2027, 1, 30)


class MetroBuild(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.routes = {r["id"]: r for r in gtfs.build(build_gtfs_metro_zip(), START, END)}

    def test_metro_lines_are_their_own_routes(self):
        self.assertEqual(sorted(self.routes), ["gtfs-1-1-BAL", "gtfs-2-2-WER", "gtfs-5-5-AB"])
        metro = self.routes["gtfs-2-2-WER"]
        self.assertEqual(metro["title"], "Werribee (Metro)")
        self.assertEqual(metro["mode"], "METRO")

    def test_shared_stations_have_the_same_names(self):
        metro = set(self.routes["gtfs-2-2-WER"]["stations"])
        vline = set(self.routes["gtfs-1-1-BAL"]["stations"])
        self.assertEqual(metro & vline, {"Footscray", "Southern Cross"})
        self.assertIn("Werribee", metro)
        self.assertIn("Flinders Street", metro)

    def test_metro_services_are_trains_with_replacement_buses(self):
        services = self.routes["gtfs-2-2-WER"]["tables"][0]["services"]
        self.assertEqual([(s["mode"], s["note"]) for s in services],
                         [("TRAIN", None), ("COACH", "Replacement bus")])
        t = self.routes["gtfs-2-2-WER"]["tables"][0]
        first = services[0]["stops"][0]
        self.assertEqual((t["stations"][first[0]], first[2], first[4]), ("Werribee", 17 * 60 + 5, "1"))


class MetroIndex(unittest.TestCase):
    def test_metro_is_an_optional_pack(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "gtfs.zip").write_bytes(build_gtfs_metro_zip())
            buf = io.StringIO()

            def down(extra):
                raise OSError("V/Line not needed here")

            with mock.patch.object(scrape, "list_timetables", down), \
                    mock.patch.object(sys, "argv", ["scrape.py", "--out", str(d / "data"),
                                                    "--gtfs-zip", str(d / "gtfs.zip"),
                                                    "--today", "2026-12-02"]), \
                    redirect_stdout(buf):
                scrape.main()
            index = json.loads((d / "data" / "index.json").read_text())
            self.assertTrue((d / "data" / "timetables" / "gtfs-2-2-WER.json").exists())
        by_id = {e["id"]: e for e in index["timetables"]}
        self.assertEqual(by_id["gtfs-2-2-WER"]["pack"], "metro")
        self.assertEqual(by_id["gtfs-2-2-WER"]["sections"], ["Metro"])
        self.assertNotIn("pack", by_id["gtfs-1-1-BAL"])
        self.assertNotIn("pack", by_id["gtfs-5-5-AB"])
        # How big each pack is, for Settings.
        self.assertGreater(index["packs"]["metro"]["bytes"], 0)
        self.assertEqual(index["packs"]["metro"]["routes"], 1)


if __name__ == "__main__":
    unittest.main()
