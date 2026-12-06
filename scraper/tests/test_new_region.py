import json
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

import new_region
from make_gtfs import _csv, _zip

# A small open feed: two rail stations near Brisbane, a bus stop far away,
# and the agency's time zone.
FEED = {
    "agency.txt": [
        ["agency_id", "agency_name", "agency_url", "agency_timezone"],
        ["QR", "Queensland Rail", "https://www.queenslandrail.com.au", "Australia/Brisbane"],
    ],
    "stops.txt": [
        ["stop_id", "stop_name", "stop_lat", "stop_lon"],
        ["IP", "Ipswich station", "-27.6150", "152.7600"],
        ["RS", "Roma Street station", "-27.4660", "153.0190"],
        ["B", "Far away bus stop", "-26.0000", "151.0000"],
    ],
    "routes.txt": [
        ["route_id", "agency_id", "route_short_name", "route_long_name", "route_type"],
        ["IPRS", "QR", "IPRS", "Ipswich - Roma Street", "2"],
        ["X", "QR", "X", "Express bus", "3"],
    ],
    "trips.txt": [
        ["route_id", "service_id", "trip_id"],
        ["IPRS", "WD", "T1"],
        ["X", "WD", "B1"],
    ],
    "stop_times.txt": [
        ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence"],
        ["T1", "07:10:00", "07:10:00", "IP", "1"],
        ["T1", "07:58:00", "07:58:00", "RS", "2"],
        ["B1", "08:00:00", "08:00:00", "B", "1"],
    ],
}
ZIP = _zip({name: _csv(rows) for name, rows in FEED.items()})
HAS_ZONES = Path("/usr/share/zoneinfo/zone.tab").exists()


class Draft(unittest.TestCase):
    def test_what_the_feed_says_about_itself(self):
        info = new_region.inspect(ZIP)
        self.assertEqual(info["timezone"], "Australia/Brisbane")
        self.assertEqual(info["agencies"], ["Queensland Rail"])
        self.assertEqual(info["modes"], {"TRAIN": 1, "BUS": 1})

    @unittest.skipUnless(HAS_ZONES, "needs the system's time zone tables")
    def test_a_draft_entry_for_regions_json(self):
        entry = new_region.draft(ZIP, "https://example.org/gtfs.zip", "bne", "Brisbane", short="Brisbane", abbr="Bne")
        self.assertEqual(entry, {
            "id": "bne",
            "country": "AU",
            "countryName": "Australia",
            "abbr": "Bne",
            "name": "Brisbane",
            "short": "Brisbane",
            "network": "Queensland Rail",
            "timezone": "Australia/Brisbane",
            # Around the rail stations only (0.1 degrees of margin), not the far bus stop.
            "area": [-27.8, 152.6, -27.3, 153.2],
            "data": "data/regions/bne/",
            "gtfs": "https://example.org/gtfs.zip",
            "routeTypes": [2],
            "labels": {"Train": "Train stations"},
            "credit": new_region.CREDIT_TODO,
        })

    @unittest.skipUnless(HAS_ZONES, "needs the system's time zone tables")
    def test_written_into_regions_json(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "regions.json"
            path.write_text(json.dumps({"regions": [{"id": "vic"}]}, indent=2) + "\n")
            new_region.add(path, new_region.draft(ZIP, "https://example.org/g.zip", "bne", "Brisbane"))
            regions = json.loads(path.read_text())["regions"]
            self.assertEqual([r["id"] for r in regions], ["vic", "bne"])
            with self.assertRaises(SystemExit):
                new_region.add(path, regions[1])  # the same id twice

    def test_a_feed_behind_a_key_is_refused(self):
        def needs_key(url):
            raise new_region.HTTPError(url, 401, "Unauthorized", {}, None)
        with self.assertRaises(SystemExit) as stop:
            new_region.download("https://example.org/gtfs.zip", needs_key)
        self.assertIn("API key", str(stop.exception))


class PublishedRegions(unittest.TestCase):
    def test_every_published_region_has_its_credit_written(self):
        regions = json.loads((HERE.parent.parent / "src" / "regions.json").read_text())["regions"]
        for r in regions:
            self.assertNotEqual(r["credit"], new_region.CREDIT_TODO, r["id"])
            self.assertNotIn("TODO", r["credit"], r["id"])


if __name__ == "__main__":
    unittest.main()
