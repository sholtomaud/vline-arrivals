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

import compact
import gtfs
import scrape
from make_gtfs import build_gtfs_zip
from make_gtfs_tram import build_gtfs_tram_zip

START, END = date(2026, 11, 29), date(2027, 1, 30)


def route(title="Ballarat", services=None, calendars=None):
    return {"id": "gtfs-1-X", "title": title, "tables": [{
        "direction": {"from": "Southern Cross", "to": "Wendouree", "via": None},
        "dayLabel": "GTFS calendar",
        "days": {"weekdays": list(range(7)), "publicHolidays": False, "dates": []},
        "stations": ["Southern Cross", "Footscray", "Wendouree"],
        "coords": [[-37.818, 144.953], None, [-37.54, 143.82]],
        "calendars": calendars or {"WK": ["2026-12-07", "2026-12-08", "2026-12-09"]},
        "services": services or [
            {"mode": "TRAIN", "note": None, "cal": "WK",
             "stops": [[0, 1020, 1020, "", "8"], [1, 1028, 1029, "d"], [2, 1105, 1105, ""]]},
            {"mode": "TRAIN", "note": None, "cal": "WK",
             "stops": [[0, 1040, 1040, "", "8"], [1, 1048, 1049, "d"], [2, 1125, 1125, ""]]},
            {"mode": "COACH", "note": "Replacement coach", "cal": "WK",
             "stops": [[0, 1100, 1100, ""], [2, 1210, 1210, ""]]},
        ],
    }]}


class RoundTrip(unittest.TestCase):
    def test_expanding_gives_back_the_route(self):
        r = route()
        self.assertEqual(compact.expand(compact.pack(r)), r)

    def test_a_pattern_is_stored_once(self):
        packed = compact.pack(route())["tables"][0]
        self.assertEqual(len(packed["patterns"]), 2)  # the two trains share one
        self.assertEqual(packed["services"][0][:2], [0, 1020])
        self.assertEqual(packed["services"][1][:2], [0, 1040])

    def test_dates_in_order_become_a_start_and_a_run_of_days(self):
        cals = {"A": ["2026-12-07", "2026-12-08", "2026-12-10"], "B": []}
        packed = compact.pack(route(calendars=cals))["tables"][0]["calendars"]
        self.assertEqual(packed["A"], {"from": "2026-12-07", "on": "1101"})
        self.assertEqual(packed["B"], [])
        # Dates out of order are kept as they are.
        odd = {"A": ["2026-12-08", "2026-12-07"]}
        r = route(calendars=odd)
        self.assertEqual(compact.pack(r)["tables"][0]["calendars"]["A"], odd["A"])
        self.assertEqual(compact.expand(compact.pack(r)), r)

    def test_dates_across_a_month_and_a_year(self):
        cals = {"A": ["2026-12-31", "2027-01-01", "2027-01-03"]}
        r = route(calendars=cals)
        self.assertEqual(compact.pack(r)["tables"][0]["calendars"]["A"], {"from": "2026-12-31", "on": "1101"})
        self.assertEqual(compact.expand(compact.pack(r)), r)

    def test_a_route_that_cannot_be_packed_is_left_alone(self):
        # PDF services have their own days and may have missing times.
        pdf = route(services=[{"mode": "TRAIN", "note": None, "days": {"weekdays": [1], "publicHolidays": False,
                                                                       "dates": []},
                               "stops": [[0, None, 1020, ""], [2, 1105, None, ""]]}])
        self.assertIsNone(compact.pack(pdf))

    def test_the_built_test_feeds_round_trip(self):
        for feed in (build_gtfs_zip(), build_gtfs_tram_zip()):
            for r in gtfs.build(feed, START, END):
                body = {"id": r["id"], "title": r["title"], "tables": r["tables"]}
                packed = compact.pack(body)
                self.assertIsNotNone(packed, r["id"])
                self.assertEqual(compact.expand(json.loads(json.dumps(packed))), body, r["id"])

    def test_trams_all_day_are_much_smaller(self):
        stops = [[i, 300 + 2 * i, 300 + 2 * i, ""] for i in range(40)]
        services = [{"mode": "TRAM", "note": None, "cal": "WK",
                     "stops": [[i, a + 8 * k, d + 8 * k, f] for i, a, d, f in stops]} for k in range(130)]
        r = route(services=services)
        r["tables"][0]["stations"] = [f"Stop {i}" for i in range(40)]
        r["tables"][0]["coords"] = [None] * 40
        plain, small = len(json.dumps(r, separators=(",", ":"))), len(compact.dumps(compact.pack(r)))
        self.assertLess(small * 10, plain)


class Published(unittest.TestCase):
    def test_each_gtfs_route_also_has_a_compact_file(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "gtfs.zip").write_bytes(build_gtfs_tram_zip())
            (d / "data" / "timetables-v2").mkdir(parents=True)
            stale = d / "data" / "timetables-v2" / "gtfs-1-GONE.json"
            stale.write_text("{}")
            with mock.patch.object(scrape, "list_timetables", lambda extra: []), \
                    mock.patch.object(sys, "argv", ["scrape.py", "--out", str(d / "data"),
                                                    "--gtfs-zip", str(d / "gtfs.zip"), "--today", "2026-12-02"]), \
                    redirect_stdout(io.StringIO()):
                scrape.main()
            data = d / "data"
            index = json.loads((data / "index.json").read_text())
            tram = next(e for e in index["timetables"] if e["id"] == "gtfs-3-3-96")
            path = data / "timetables-v2" / "gtfs-3-3-96.json"
            body = path.read_text()
            self.assertEqual(tram["compact"], compact.sha256(body))
            self.assertEqual(compact.expand(json.loads(body)),
                             json.loads((data / "timetables" / "gtfs-3-3-96.json").read_text()))
            # The pack's size is what a phone downloads: the compact file.
            self.assertEqual(index["packs"]["tram"]["bytes"], path.stat().st_size)
            self.assertFalse(stale.exists())


if __name__ == "__main__":
    unittest.main()
