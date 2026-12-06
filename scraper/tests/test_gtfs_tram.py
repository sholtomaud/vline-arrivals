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
from make_gtfs_flat import build_flat_zip
from make_gtfs_tram import build_gtfs_tram_zip

START, END = date(2026, 11, 29), date(2027, 1, 30)


class TramStopNames(unittest.TestCase):
    def test_stop_numbers_are_dropped(self):
        self.assertEqual(gtfs.clean_stop_name("8-Southern Cross Railway Station/Spencer St (Melbourne City)"),
                         "Southern Cross")
        self.assertEqual(gtfs.clean_stop_name("D1-Flinders St Railway Station/Swanston St (Melbourne City)"),
                         "Flinders St")

    def test_street_corner_tram_stops_keep_the_corner(self):
        # A suburb has many tram stops: 'St Kilda' alone would merge them into one place.
        self.assertEqual(gtfs.clean_stop_name("138-Acland St/Carlisle St (St Kilda)"),
                         "Acland St/Carlisle St, St Kilda")
        self.assertEqual(gtfs.clean_stop_name("125-Sydney Rd/Brunswick Rd (Brunswick)"),
                         "Sydney Rd/Brunswick Rd, Brunswick")

    def test_stop_codes_after_a_hash_are_dropped(self):
        # Some stops in the live feed: 'Name #<stop code>'.
        self.assertEqual(gtfs.clean_stop_name("Acland St #139"), "Acland St")
        self.assertEqual(gtfs.clean_stop_name("North Melbourne Town Hall  #12"), "North Melbourne Town Hall")
        self.assertEqual(gtfs.clean_stop_name("Olympic Boulevard #7D"), "Olympic Boulevard")

    def test_a_corner_without_numbers_is_preferred(self):
        self.assertEqual(gtfs.clean_stop_name("MCG Gates 4-7/John Cain Arena #7C"), "John Cain Arena")

    def test_coach_stops_still_take_the_town(self):
        self.assertEqual(gtfs.clean_stop_name("High St/Hume Hwy (Wodonga)"), "Wodonga")
        self.assertEqual(gtfs.clean_stop_name("85 Franklin St"), "Franklin St")


class TramBuild(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.routes = {r["id"]: r for r in gtfs.build(build_gtfs_tram_zip(), START, END)}

    def test_tram_routes_are_an_optional_pack(self):
        tram = self.routes["gtfs-3-3-96"]
        self.assertEqual(tram["title"], "St Kilda Beach - East Brunswick (tram)")
        self.assertEqual((tram["mode"], tram["pack"]), ("TRAM", "tram"))

    def test_trams_cover_two_weeks_not_nine(self):
        # Trams run so often that nine weeks of them is too much for a phone;
        # the weekly update keeps two weeks ahead.
        tram, train = self.routes["gtfs-3-3-96"], self.routes["gtfs-1-1-BAL"]
        last = lambda r: max(d for t in r["tables"] for ds in t["calendars"].values() for d in ds)
        self.assertEqual(tram["validTo"], "2026-12-14")
        self.assertLessEqual(last(tram), "2026-12-14")
        self.assertNotIn("validTo", train)
        self.assertGreater(last(train), "2026-12-14")

    def test_tram_services_are_trams_with_replacement_buses(self):
        services = self.routes["gtfs-3-3-96"]["tables"][0]["services"]
        self.assertEqual([(s["mode"], s["note"]) for s in services],
                         [("TRAM", None), ("COACH", "Replacement bus")])

    def test_trams_meet_trains_at_the_station(self):
        stations = set(self.routes["gtfs-3-3-96"]["stations"])
        self.assertIn("Southern Cross", stations)
        self.assertIn("Southern Cross", self.routes["gtfs-1-1-BAL"]["stations"])
        self.assertIn("Acland St/Carlisle St, St Kilda", stations)


class Departures(unittest.TestCase):
    def test_stops_with_a_platform_are_counted(self):
        # A stop with a platform has five fields: [station, arr, dep, flag, platform].
        tables = [{"stations": ["Werribee", "Footscray"], "calendars": {"W": ["2026-12-02"]},
                   "services": [{"cal": "W", "stops": [[0, None, 1025, "", "1"], [1, 1042, 1043, ""]]}]}]
        self.assertEqual(gtfs.gtfs_departures(tables, "2026-12-02"), {("werribee", 1025), ("footscray", 1043)})


class RegionPacks(unittest.TestCase):
    def test_a_region_pack_is_built_from_its_route_types(self):
        # SEQ's ferries are a pack; here the flat feed's bus route stands in for them.
        regions = [{"id": "seq", "gtfs": "https://example.invalid/seq.zip", "credit": "Translink (test)",
                    "routeTypes": [2], "packs": {"ferry": {"title": "Ferries", "noun": "ferry",
                                                           "plural": "ferries", "routeTypes": [3]}}}]
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "gtfs.zip").write_bytes(build_flat_zip())

            def no_pdfs(extra):
                raise AssertionError("V/Line PDFs are only for Victoria")

            with mock.patch.object(scrape, "list_timetables", no_pdfs), \
                    mock.patch.object(scrape, "load_regions", lambda: regions), \
                    mock.patch.object(sys, "argv", ["scrape.py", "--region", "seq", "--out", str(d / "seq"),
                                                    "--gtfs-zip", str(d / "gtfs.zip"),
                                                    "--today", "2026-12-02"]), \
                    redirect_stdout(io.StringIO()):
                scrape.main()
            index = json.loads((d / "seq" / "index.json").read_text())
        by_id = {e["id"]: e for e in index["timetables"]}
        self.assertEqual(sorted(by_id), ["gtfs-seq-60", "gtfs-seq-IPRS", "gtfs-seq-JND"])
        self.assertEqual(by_id["gtfs-seq-60"]["pack"], "ferry")
        self.assertNotIn("pack", by_id["gtfs-seq-IPRS"])
        self.assertEqual(index["packs"]["ferry"]["routes"], 1)
        self.assertGreater(index["packs"]["ferry"]["bytes"], 0)


if __name__ == "__main__":
    unittest.main()
