import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

import catalogue
import scrape
from make_gtfs_bus import build_gtfs_bus_zip


def entry(i, stations, pack=None):
    return {"id": f"r{i}", "title": f"Route {i}", "stations": stations, "sha256": str(i),
            **({"pack": pack} if pack else {})}


INDEX = {"hash": "h", "timetables": [entry(1, ["Ballarat", "Southern Cross"]),
                                     entry(2, ["Ringwood", "Station St/Main Rd, Ringwood"], "bus"),
                                     entry(3, ["Ringwood", "Mitcham"], "bus"),
                                     entry(4, ["Acland St"], "tram")],
         "packs": {"bus": {"routes": 2, "bytes": 10}, "tram": {"routes": 1, "bytes": 5}}}


class Split(unittest.TestCase):
    def test_a_pack_with_its_own_list_leaves_the_index(self):
        with tempfile.TemporaryDirectory() as d:
            index = catalogue.split(json.loads(json.dumps(INDEX)), {"bus"}, Path(d))
            self.assertEqual([e["id"] for e in index["timetables"]], ["r1", "r4"])
            body = (Path(d) / "packs" / "bus.json").read_text()
            self.assertEqual(index["packs"]["bus"]["catalogue"], catalogue.sha256(body))
            self.assertEqual(index["packs"]["bus"]["catalogueBytes"], len(body.encode()))
            self.assertNotIn("catalogue", index["packs"]["tram"])
            # Each stop name once; routes list them by number.
            listed = json.loads(body)
            self.assertEqual(listed["stops"], ["Mitcham", "Ringwood", "Station St/Main Rd, Ringwood"])
            self.assertEqual([e["stations"] for e in listed["timetables"]], [[1, 2], [1, 0]])

    def test_reading_puts_the_index_back_together(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "index.json").write_text(json.dumps(catalogue.split(json.loads(json.dumps(INDEX)), {"bus"}, d)))
            merged = catalogue.read_index(d / "index.json")
            self.assertEqual(sorted(e["id"] for e in merged["timetables"]), ["r1", "r2", "r3", "r4"])
            self.assertEqual(next(e for e in merged["timetables"] if e["id"] == "r2"), INDEX["timetables"][1])
            self.assertEqual(merged["packs"]["bus"]["routes"], 2)
            self.assertNotIn("catalogue", merged["packs"]["bus"])

    def test_no_index_reads_as_empty(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(catalogue.read_index(Path(d) / "index.json"), {})


class Published(unittest.TestCase):
    def run_scrape(self, d: Path) -> str:
        out = io.StringIO()
        with mock.patch.object(scrape, "list_timetables", lambda extra: []), \
                mock.patch.object(sys, "argv", ["scrape.py", "--out", str(d / "data"), "--gtfs-zip",
                                                str(d / "gtfs.zip"), "--today", "2026-12-02"]), \
                redirect_stdout(out):
            scrape.main()
        return out.getvalue()

    def test_victorias_buses_are_listed_in_their_own_file(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "gtfs.zip").write_bytes(build_gtfs_bus_zip())
            self.run_scrape(d)
            index = json.loads((d / "data" / "index.json").read_text())
            self.assertFalse([e for e in index["timetables"] if e.get("pack") == "bus"])
            self.assertTrue((d / "data" / "packs" / "bus.json").exists())
            self.assertIn("catalogue", index["packs"]["bus"])
            # The bus route's timetable is still published.
            self.assertTrue((d / "data" / "timetables-v2" / "gtfs-4-4-901.json").exists())
            # A second run with nothing new changes nothing.
            self.assertIn("\nunchanged", self.run_scrape(d))
            self.assertTrue((d / "data" / "timetables-v2" / "gtfs-4-4-901.json").exists())


if __name__ == "__main__":
    unittest.main()
