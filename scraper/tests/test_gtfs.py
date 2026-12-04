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

import gtfs  # noqa: E402
import scrape  # noqa: E402
from make_fixture import build, build_temporary  # noqa: E402
from make_gtfs import build_gtfs_zip  # noqa: E402

START, END = date(2026, 11, 29), date(2027, 1, 30)


def stop(route, table, service, station):
    t = route["tables"][table]
    i = t["stations"].index(station)
    return next((s for s in t["services"][service]["stops"] if s[0] == i), None)


class Names(unittest.TestCase):
    def test_clean_stop_names(self):
        self.assertEqual(gtfs.clean_stop_name("Southern Cross Railway Station (Melbourne City)"), "Southern Cross")
        self.assertEqual(gtfs.clean_stop_name("Ballarat Railway Station/Lydiard St North (Ballarat Central)"),
                         "Ballarat")
        self.assertEqual(gtfs.clean_stop_name("Apollo Bay/Great Ocean Rd (Apollo Bay)"), "Apollo Bay")
        self.assertEqual(gtfs.clean_stop_name("Bacchus Marsh Railway Station (Maddingley)"), "Bacchus Marsh")
        self.assertEqual(gtfs.clean_stop_name("Ballarat Base Hospital"), "Ballarat Base Hospital")
        self.assertEqual(gtfs.clean_stop_name("85 Franklin St (Adelaide)"), "Adelaide")
        self.assertEqual(gtfs.clean_stop_name("63-65 Hade Ave (Inverloch)"), "Inverloch")
        self.assertEqual(gtfs.clean_stop_name("High St/Hume Hwy (Wodonga)"), "Wodonga")
        self.assertEqual(gtfs.clean_stop_name("General Store/Main St (Nathalia)"), "Nathalia")
        self.assertEqual(gtfs.clean_stop_name("Doveton St/Mair St (Ballarat Central)"), "Ballarat Central")
        self.assertEqual(gtfs.clean_stop_name("85 Franklin St"), "Franklin St")
        self.assertEqual(gtfs.clean_stop_name("63-65 Hade Ave"), "Hade Ave")
        self.assertEqual(gtfs.clean_stop_name("Brambuk the National Park and Cultural Centre (Halls Gap)"),
                         "Halls Gap")


class Build(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.routes = {r["id"]: r for r in gtfs.build(build_gtfs_zip(), START, END)}

    def test_only_regional_train_and_coach(self):
        self.assertEqual(sorted(self.routes), ["gtfs-1-1-BAL", "gtfs-5-5-AB"])
        self.assertEqual(self.routes["gtfs-5-5-AB"]["title"], "Ballarat - Apollo Bay (coach)")

    def test_official_stop_names(self):
        self.assertEqual(self.routes["gtfs-1-1-BAL"]["stations"],
                         ["Bacchus Marsh", "Ballarat", "Footscray", "Southern Cross", "Wendouree"])

    def test_calendars_apply_exceptions(self):
        t = self.routes["gtfs-1-1-BAL"]["tables"][0]
        regular = next(s for s in t["services"] if len(s["stops"]) == 5)
        works = [s for s in t["services"] if s is not regular]
        self.assertNotIn("2026-12-02", t["calendars"][regular["cal"]])
        self.assertIn("2026-12-07", t["calendars"][regular["cal"]])
        self.assertNotIn("2026-12-05", t["calendars"][regular["cal"]])
        for s in works:
            self.assertEqual(t["calendars"][s["cal"]], ["2026-11-30", "2026-12-01", "2026-12-02",
                                                        "2026-12-03", "2026-12-04"])

    def test_replacement_bus_and_flags(self):
        t = self.routes["gtfs-1-1-BAL"]["tables"][0]
        modes = sorted((s["mode"], s["note"]) for s in t["services"])
        self.assertIn(("COACH", "Replacement coach"), modes)
        regular = next(s for s in t["services"] if len(s["stops"]) == 5)
        fy = t["stations"].index("Footscray")
        wen = t["stations"].index("Wendouree")
        self.assertEqual(next(s for s in regular["stops"] if s[0] == fy)[3], "u")
        self.assertEqual(next(s for s in regular["stops"] if s[0] == wen), [wen, 1143, 1143, "d"])

    def test_one_name_means_one_place(self):
        stations = self.routes["gtfs-5-5-AB"]["stations"]
        self.assertIn("General Store, Nathalia", stations)
        self.assertIn("General Store, Goroke", stations)
        self.assertNotIn("General Store", stations)
        self.assertIn("Ballarat", stations)  # two bays 100 m apart stay one place

    def test_coach_bays_merge_and_past_midnight(self):
        t = self.routes["gtfs-5-5-AB"]["tables"][0]
        c1 = next(s for s in t["services"] if s["stops"][0][1] == 600)
        c2 = next(s for s in t["services"] if s["stops"][0][2] == 23 * 60 + 50)
        self.assertEqual([t["stations"][s[0]] for s in c1["stops"]], ["Ballarat", "Apollo Bay"])
        self.assertEqual(c1["stops"][0][1:3], [600, 605])
        self.assertEqual(c2["stops"][-1][1], 26 * 60 + 40)


class Coverage(unittest.TestCase):
    def test_pdf_departures_found_in_gtfs(self):
        g = [{"stations": ["Southern Cross"], "calendars": {"X": ["2026-12-02"]},
              "services": [{"cal": "X", "stops": [[0, m, m, ""]]} for m in (600, 620, 640, 660, 680)]}]
        days = {"weekdays": [2], "publicHolidays": False, "dates": []}
        pdf = [{"stations": ["SOUTHERN CROSS"], "days": days,
                "services": [{"stops": [[0, None, m, ""]]} for m in (601, 620, 640, 660, 700)]}]
        self.assertEqual(gtfs.pdf_covered(pdf, g, ["2026-12-02"]), 0.8)
        self.assertIsNone(gtfs.pdf_covered(pdf[:0], g, ["2026-12-02"]))


class ScrapeWithGtfs(unittest.TestCase):
    def test_gtfs_first_pdfs_as_fallback(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            build(d / "r.pdf")
            build_temporary(d / "t.pdf")
            (d / "gtfs.zip").write_bytes(build_gtfs_zip())
            regular = {"id": "11111111-1111-1111-1111-111111111111", "title": "Wendouree - Melbourne",
                       "url": "u1", "temporary": False, "validFrom": "2026-08-23", "validTo": None, "sections": []}
            temp = {"id": "22222222-2222-2222-2222-222222222222", "title": "Ballarat temporary timetable",
                    "url": "u2", "temporary": True, "validFrom": "2026-11-30", "validTo": "2026-12-06",
                    "sections": []}
            files = {"u1": (d / "r.pdf").read_bytes(), "u2": (d / "t.pdf").read_bytes()}
            buf = io.StringIO()
            with mock.patch.object(scrape, "list_timetables", lambda extra: [dict(regular), dict(temp)]), \
                    mock.patch.object(scrape, "fetch", lambda url, tries=3: files[url]), \
                    mock.patch.object(sys, "argv", ["scrape.py", "--out", str(d / "data"),
                                                    "--gtfs-zip", str(d / "gtfs.zip"),
                                                    "--today", "2026-12-02"]), \
                    redirect_stdout(buf):
                scrape.main()
            index = json.loads((d / "data" / "index.json").read_text())
        by_id = {e["id"]: e for e in index["timetables"]}
        self.assertEqual(index["gtfs"]["routes"], 2)
        self.assertEqual(by_id["gtfs-1-1-BAL"]["source"], "gtfs")
        self.assertTrue(by_id[regular["id"]]["fallback"])
        self.assertEqual(by_id[temp["id"]]["source"], "pdf")
        self.assertIn("superseded", by_id[temp["id"]])
        self.assertEqual(index["timetables"][0]["source"], "gtfs")
        self.assertEqual((by_id["gtfs-1-1-BAL"]["validFrom"], by_id["gtfs-1-1-BAL"]["validTo"]),
                         ("2026-12-01", "2027-02-02"))


class VLineDown(unittest.TestCase):
    def test_gtfs_still_published_when_vline_is_down(self):
        def down(extra):
            raise OSError("503 Service Unavailable")

        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "gtfs.zip").write_bytes(build_gtfs_zip())
            buf = io.StringIO()
            with mock.patch.object(scrape, "list_timetables", down), \
                    mock.patch.object(sys, "argv", ["scrape.py", "--out", str(d / "data"),
                                                    "--gtfs-zip", str(d / "gtfs.zip"), "--today", "2026-12-02"]), \
                    redirect_stdout(buf), mock.patch("sys.stderr", io.StringIO()):
                status = scrape.main()
            index = json.loads((d / "data" / "index.json").read_text())
        self.assertEqual(status, 0)
        self.assertEqual({e["source"] for e in index["timetables"]}, {"gtfs"})


if __name__ == "__main__":
    unittest.main()
