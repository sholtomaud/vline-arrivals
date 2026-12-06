import sys
import unittest
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

import gtfs
from make_gtfs_flat import build_flat_zip

START, END = date(2026, 11, 29), date(2027, 1, 30)


class Modes(unittest.TestCase):
    def test_every_gtfs_route_type_has_a_mode(self):
        cases = {
            "0": "TRAM", "1": "METRO", "2": "TRAIN", "3": "BUS", "4": "FERRY",
            "5": "TRAM", "6": "CABLE_CAR", "7": "FUNICULAR", "11": "BUS", "12": "MONORAIL",
            "100": "TRAIN", "109": "TRAIN", "117": "TRAIN", "200": "COACH", "202": "COACH",
            "400": "METRO", "401": "METRO", "700": "BUS", "715": "BUS", "900": "TRAM",
            "1000": "FERRY", "1200": "FERRY", "1300": "CABLE_CAR", "1400": "FUNICULAR",
            "": "TRAIN", "x": "TRAIN",
        }
        self.assertEqual({t: gtfs.mode_for(t) for t in cases}, cases)

    def test_a_region_with_buses_names_them(self):
        routes = {r["id"]: r for r in gtfs.build_flat(build_flat_zip(), START, END, "seq", [2, 3])}
        self.assertEqual(sorted(routes), ["gtfs-seq-60", "gtfs-seq-IPRS", "gtfs-seq-JND"])
        bus = routes["gtfs-seq-60"]
        self.assertEqual(bus["mode"], "BUS")
        self.assertEqual({s["mode"] for t in bus["tables"] for s in t["services"]}, {"BUS"})
        self.assertEqual(routes["gtfs-seq-IPRS"]["mode"], "TRAIN")


if __name__ == "__main__":
    unittest.main()
