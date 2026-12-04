import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

from make_fixture import build, build_info_header, build_temporary  # noqa: E402
from parse_pdf import parse_dates, parse_days, parse_pdf  # noqa: E402
from scrape import describe  # noqa: E402


def hhmm(m):
    return None if m is None else f"{m // 60:02d}:{m % 60:02d}"


class ParsePdf(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "fixture.pdf"
            build(path)
            cls.tables = parse_pdf(path.read_bytes(), 2026)

    def stop(self, table, service, station):
        idx = table["stations"].index(station)
        return next((s for s in table["services"][service]["stops"] if s[0] == idx), None)

    def test_finds_both_directions(self):
        self.assertEqual(len(self.tables), 3)
        down, up, _ = self.tables
        self.assertEqual(down["direction"]["from"], "Melbourne")
        self.assertEqual(down["direction"]["to"], "Wendouree")
        self.assertEqual(up["direction"]["to"], "Melbourne")

    def test_days(self):
        down, up, _ = self.tables
        self.assertEqual(down["dayLabel"], "Monday to Friday")
        self.assertEqual(down["days"]["weekdays"], [0, 1, 2, 3, 4])
        self.assertEqual(up["days"]["weekdays"], [5])

    def test_stations_in_order(self):
        down = self.tables[0]
        self.assertEqual(down["stations"][0], "Southern Cross")
        self.assertEqual(down["stations"][-1], "Wendouree")
        self.assertEqual(down["stations"].count("Ballarat"), 1)
        self.assertEqual(len(down["stations"]), 13)

    def test_all_twelve_services(self):
        down = self.tables[0]
        self.assertEqual(len(down["services"]), 12)
        self.assertEqual(down["services"][6]["note"], "A")

    def test_times_and_flags(self):
        down = self.tables[0]
        sc = self.stop(down, 2, "Southern Cross")
        self.assertEqual(hhmm(sc[2]), "17:38")
        fy = self.stop(down, 2, "Footscray")
        self.assertEqual(fy[3], "u")
        bal = self.stop(down, 2, "Ballarat")
        self.assertEqual((hhmm(bal[1]), hhmm(bal[2])), ("18:54", "18:56"))
        self.assertEqual(hhmm(self.stop(down, 2, "Wendouree")[1]), "19:03")

    def test_dash_and_blank_mean_no_stop(self):
        down = self.tables[0]
        self.assertIsNone(self.stop(down, 2, "Ardeer"))       # dash
        self.assertIsNone(self.stop(down, 3, "Wendouree"))    # blank, terminates at Bacchus Marsh
        self.assertEqual(hhmm(self.stop(down, 3, "Bacchus Marsh")[1]), "18:29")

    def test_past_midnight(self):
        up = self.tables[1]
        last = self.stop(up, 2, "Southern Cross")
        self.assertEqual(last[1], 24 * 60 + 53)
        self.assertEqual(self.stop(up, 1, "Southern Cross")[1], 24 * 60 + 3)


    def test_side_by_side_day_blocks(self):
        t = self.tables[2]
        days = [s["days"]["weekdays"] for s in t["services"]]
        self.assertEqual(days[0], [0, 1, 2, 3, 4])
        self.assertEqual(days[1], [0, 1, 2, 3, 4])
        self.assertEqual(days[2], [4], "the Fri code narrows its column")
        self.assertEqual(days[3:], [[5], [5], [5]])
        self.assertEqual(t["services"][3]["dayLabel"], "Saturday")


class Temporary(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "temp.pdf"
            build_temporary(path)
            cls.tables = parse_pdf(path.read_bytes(), 2026, 11)

    def test_date_range_heading(self):
        t = self.tables[0]
        self.assertEqual(t["days"]["dates"], ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"])
        self.assertEqual(t["direction"]["to"], "Wendouree")

    def test_trains_and_coaches(self):
        t = self.tables[0]
        self.assertEqual([s["mode"] for s in t["services"]], ["TRAIN", "COACH", "TRAIN", "COACH"])
        coach = t["services"][1]
        self.assertEqual([t["stations"][s[0]] for s in coach["stops"]], ["Ballarat", "Wendouree"])


class InfoHeader(unittest.TestCase):
    def test_columns_from_service_information_row(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "dp.pdf"
            build_info_header(path)
            tables = parse_pdf(path.read_bytes(), 2026, 8)
        self.assertEqual(len(tables), 1)
        t = tables[0]
        self.assertEqual([s["note"] for s in t["services"]], ["G", "B", "G", "B"])
        self.assertEqual(t["stations"][-1], "Deer Park")
        dp = t["stations"].index("Deer Park")
        self.assertEqual([next(st[1] for st in s["stops"] if st[0] == dp) for s in t["services"]],
                         [304, 333, 351, 371])
        self.assertEqual(t["days"]["weekdays"], [0, 1, 2, 3, 4])


class Helpers(unittest.TestCase):
    def test_dates(self):
        self.assertEqual(parse_dates("Monday 14 to Wednesday 16 December", 2026),
                         ["2026-12-14", "2026-12-15", "2026-12-16"])
        self.assertEqual(parse_dates("Thu 10 & Fri 11 Dec", 2026), ["2026-12-10", "2026-12-11"])
        self.assertEqual(parse_dates("Monday 28 December to Sunday 3 January", 2026, 12),
                         ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31",
                          "2027-01-01", "2027-01-02", "2027-01-03"])
        self.assertEqual(parse_dates("Monday to Friday", 2026), [])

    def test_abbreviations(self):
        self.assertEqual(parse_days("Mon, Thu")["weekdays"], [0, 3])
        self.assertEqual(parse_days("Tu, W, F")["weekdays"], [1, 2, 4])
        self.assertEqual(parse_days("M-F")["weekdays"], [0, 1, 2, 3, 4])
        self.assertEqual(parse_days("Mon–Thu")["weekdays"], [0, 1, 2, 3])
        self.assertEqual(parse_days("Tue-Sat")["weekdays"], [1, 2, 3, 4, 5])

    def test_parse_days(self):
        self.assertEqual(parse_days("Saturday and Sunday")["weekdays"], [5, 6])
        self.assertEqual(parse_days("Friday to Monday")["weekdays"], [0, 4, 5, 6])
        self.assertEqual(parse_days("Sunday 6 December", 2026)["dates"], ["2026-12-06"])

    def test_describe_link(self):
        e = describe({
            "href": "/getattachment/8ca71117-136c-481f-a4a9-7756b8c3dec7/Ballarat-Ararat-30Nov-6-Dec",
            "text": "Ballarat & Ararat lines temporary timetable: 30 November to 6 December "
                    "Effective: 30 Nov 2026 - 6 Dec 2026 PDF 122 kB",
            "section": "Ballarat, Ararat & Maryborough lines",
        })
        self.assertEqual(e["id"], "8ca71117-136c-481f-a4a9-7756b8c3dec7")
        self.assertTrue(e["temporary"])
        self.assertEqual((e["validFrom"], e["validTo"]), ("2026-11-30", "2026-12-06"))
        self.assertTrue(e["url"].startswith("https://www.vline.com.au/getattachment/"))


if __name__ == "__main__":
    unittest.main()
