import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

from make_fixture import build  # noqa: E402
from parse_pdf import parse_days, parse_pdf  # noqa: E402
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
        self.assertEqual(len(self.tables), 2)
        down, up = self.tables
        self.assertEqual(down["direction"]["from"], "Melbourne")
        self.assertEqual(down["direction"]["to"], "Wendouree")
        self.assertEqual(up["direction"]["to"], "Melbourne")

    def test_days(self):
        down, up = self.tables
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


class Helpers(unittest.TestCase):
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
