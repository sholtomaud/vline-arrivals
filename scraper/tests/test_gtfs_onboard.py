import sys
import unittest
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

import gtfs  # noqa: E402
from make_gtfs_onboard import build_onboard_zip  # noqa: E402


class OnBoardData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.routes = {r["id"]: r for r in gtfs.build(build_onboard_zip(), date(2026, 11, 29), date(2027, 1, 30))}
        cls.train = cls.routes["gtfs-1-1-BAL"]["tables"][0]
        cls.coach = cls.routes["gtfs-5-5-DAY"]["tables"][0]

    def test_station_coordinates_line_up_with_stations(self):
        t = self.train
        self.assertEqual(len(t["coords"]), len(t["stations"]))
        sc = t["coords"][t["stations"].index("Southern Cross")]
        self.assertAlmostEqual(sc[0], -37.8184, places=4)
        self.assertAlmostEqual(sc[1], 144.9525, places=4)

    def test_platform_numbers(self):
        t = self.train
        first = t["services"][0]["stops"]
        self.assertEqual(first[0][4], "8")  # Southern Cross, platform 8
        no_platform = first[t["stations"].index("Sunshine")]
        self.assertEqual(len(no_platform), 4)

    def test_booking_required(self):
        stops = self.coach["services"][0]["stops"]
        self.assertEqual(stops[0][3], "b")  # must book to board at Ballarat
        self.assertEqual(stops[1][3], "d")


if __name__ == "__main__":
    unittest.main()
