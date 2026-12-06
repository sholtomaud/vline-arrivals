import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

import gtfs


class StationNames(unittest.TestCase):
    def test_a_street_called_station_street_is_not_a_station(self):
        # Seen in Victoria's bus feed: this was named 'Station St', as if a railway station.
        self.assertEqual(gtfs.clean_stop_name("Station St/Main Rd (Ringwood)"), "Ringwood")

    def test_stations_are_still_stations(self):
        self.assertEqual(gtfs.clean_stop_name("Ringwood Railway Station/Maroondah Hwy (Ringwood)"), "Ringwood")
        self.assertEqual(gtfs.clean_stop_name("Roma Street station, platform 6"), "Roma Street")
        self.assertEqual(gtfs.clean_stop_name("Perth Stn Platform 7"), "Perth")
        self.assertEqual(gtfs.clean_stop_name("Brunswick Junction Stn Transwa Brunswick Junction"),
                         "Brunswick Junction")


if __name__ == "__main__":
    unittest.main()
