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
from make_gtfs import _csv, _zip
from make_gtfs_flat import FLAT, build_flat_zip

START, END = date(2026, 11, 29), date(2027, 1, 30)


class StationNames(unittest.TestCase):
    def test_other_networks_station_names(self):
        self.assertEqual(gtfs.clean_stop_name("Roma Street station, platform 6"), "Roma Street")
        self.assertEqual(gtfs.clean_stop_name("Roma Street station"), "Roma Street")
        self.assertEqual(gtfs.clean_stop_name("Perth Stn Platform 7"), "Perth")
        self.assertEqual(gtfs.clean_stop_name("Joondalup Stn"), "Joondalup")
        # Perth's regional (Transwa) stops, from the live feed.
        self.assertEqual(gtfs.clean_stop_name("Brunswick Junction Stn Transwa Brunswick Junction"),
                         "Brunswick Junction")
        self.assertEqual(gtfs.clean_stop_name("Southern Cross Stn Transwa Southern Cross"), "Southern Cross")


class FlatFeed(unittest.TestCase):
    def test_only_rail_routes(self):
        routes = {r["id"]: r for r in gtfs.build_flat(build_flat_zip(), START, END, "seq", [2])}
        self.assertEqual(sorted(routes), ["gtfs-seq-IPRS", "gtfs-seq-JND"])
        self.assertEqual(routes["gtfs-seq-IPRS"]["stations"], ["Ipswich", "Roma Street"])
        self.assertEqual(routes["gtfs-seq-IPRS"]["title"], "Ipswich - Roma Street")
        self.assertEqual(routes["gtfs-seq-JND"]["stations"], ["Joondalup", "Perth"])
        service = routes["gtfs-seq-IPRS"]["tables"][0]["services"][0]
        self.assertEqual((service["mode"], service["stops"][0][1]), ("TRAIN", 7 * 60 + 10))


class PaddedColumns(unittest.TestCase):
    def test_spaces_after_commas_are_tolerated(self):
        # Some feeds pad their CSV: "trip_id, arrival_time, stop_id".
        padded = {name: [[f" {c}" if i else c for i, c in enumerate(row)] for row in rows]
                  for name, rows in FLAT.items()}
        routes = gtfs.build_flat(_zip({n: _csv(r) for n, r in padded.items()}), START, END, "perth", [2])
        self.assertEqual(sorted(r["id"] for r in routes), ["gtfs-perth-IPRS", "gtfs-perth-JND"])
        self.assertEqual(routes[1]["stations"], ["Joondalup", "Perth"])


class RegionScrape(unittest.TestCase):
    def test_a_region_is_built_from_its_own_feed_without_pdfs(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "gtfs.zip").write_bytes(build_flat_zip())
            buf = io.StringIO()

            def no_pdfs(extra):
                raise AssertionError("V/Line PDFs are only for Victoria")

            with mock.patch.object(scrape, "list_timetables", no_pdfs), \
                    mock.patch.object(sys, "argv", ["scrape.py", "--region", "seq",
                                                    "--out", str(d / "seq"),
                                                    "--gtfs-zip", str(d / "gtfs.zip"),
                                                    "--today", "2026-12-02"]), \
                    redirect_stdout(buf):
                scrape.main()
            index = json.loads((d / "seq" / "index.json").read_text())
            self.assertTrue((d / "seq" / "timetables" / "gtfs-seq-IPRS.json").exists())
        self.assertEqual(index["region"], "seq")
        self.assertEqual(sorted(e["id"] for e in index["timetables"]), ["gtfs-seq-IPRS", "gtfs-seq-JND"])
        self.assertTrue(all(e["source"] == "gtfs" and e["sections"] == ["Train"] for e in index["timetables"]))
        self.assertIn("Translink", index["gtfs"]["licence"])
        # Three weeks ahead for other regions (enough for works warnings, half the size).
        self.assertEqual(index["timetables"][0]["validTo"], "2026-12-23")

    def test_regions_config_is_complete(self):
        regions = scrape.load_regions()
        self.assertEqual([r["id"] for r in regions][:1], ["vic"])
        for r in regions:
            for key in ("id", "name", "timezone", "area", "data", "labels", "credit"):
                self.assertIn(key, r, f"{r['id']} needs {key}")
            if r["id"] != "vic":
                self.assertTrue(r["gtfs"].startswith("https://"), r["id"])
                self.assertEqual(r["data"], f"data/regions/{r['id']}/")


if __name__ == "__main__":
    unittest.main()
