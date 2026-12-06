import sys
import unittest
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

import gtfs
from make_gtfs_bus import build_gtfs_bus_zip

START, END = date(2026, 11, 29), date(2027, 1, 30)


class BusStopNames(unittest.TestCase):
    def test_local_stops_keep_the_corner(self):
        # A suburb has many bus stops: 'Ringwood' alone would make them one place.
        self.assertEqual(gtfs.clean_stop_name("Station St/Main Rd (Ringwood)", local=True),
                         "Station St/Main Rd, Ringwood")

    def test_a_stop_at_a_station_takes_the_station(self):
        self.assertEqual(gtfs.clean_stop_name("Ringwood Railway Station/Maroondah Hwy (Ringwood)", local=True),
                         "Ringwood")

    def test_a_corner_without_a_suburb_keeps_both_streets(self):
        # Many metropolitan bus stops have no suburb in brackets.
        self.assertEqual(gtfs.clean_stop_name("College Cres/Royal Pde", local=True), "College Cres/Royal Pde")
        self.assertEqual(gtfs.clean_stop_name("Frankston-Dandenong Rd/Forest Dr", local=True),
                         "Frankston-Dandenong Rd/Forest Dr")

    def test_a_landmark_stop_keeps_the_landmark(self):
        self.assertEqual(gtfs.clean_stop_name("Holy Family Primary School/Stephensons Rd", local=True),
                         "Holy Family Primary School")
        self.assertEqual(gtfs.clean_stop_name("Greater Avalon Employment Precinct (GAEP)/Canberra Dr", local=True),
                         "Greater Avalon Employment Precinct")

    def test_opposite_a_street_number_is_the_street(self):
        self.assertEqual(gtfs.clean_stop_name("Opp 690 Creswick Rd", local=True), "Creswick Rd")
        self.assertEqual(gtfs.clean_stop_name("opp 34 The Elms Bvd", local=True), "The Elms Bvd")
        self.assertEqual(gtfs.clean_stop_name("Opp 60-68 William Angliss Dr", local=True), "William Angliss Dr")

    def test_coach_stops_still_take_the_town(self):
        self.assertEqual(gtfs.clean_stop_name("High St/Hume Hwy (Wodonga)"), "Wodonga")


class BusBuild(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.routes = {r["id"]: r for r in gtfs.build(build_gtfs_bus_zip(), START, END)}

    def test_bus_routes_are_an_optional_pack(self):
        bus = self.routes["gtfs-4-4-901"]
        self.assertEqual(bus["title"], "Frankston - Melbourne Airport (bus)")
        self.assertEqual((bus["mode"], bus["pack"]), ("BUS", "bus"))
        self.assertEqual({s["mode"] for t in bus["tables"] for s in t["services"]}, {"BUS"})

    def test_bus_stops_are_named_by_their_corner(self):
        self.assertEqual(self.routes["gtfs-4-4-901"]["stations"],
                         ["Maroondah Hwy/Wantirna Rd, Ringwood", "Ringwood", "Station St/Main Rd, Ringwood"])

    def test_coach_stops_are_unchanged(self):
        coach = next(r for r in self.routes.values() if r["mode"] == "COACH")
        self.assertFalse(any("/" in s for s in coach["stations"]))


if __name__ == "__main__":
    unittest.main()
