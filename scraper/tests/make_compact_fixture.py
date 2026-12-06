"""Writes src/services/fixtures/compact-fixture.json: routes in both formats,
so the app's expander (src/services/compact.ts) is tested against what the
scraper's packer (scraper/compact.py) writes.

    python3 scraper/tests/make_compact_fixture.py
"""

import json
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

import compact
import gtfs
from make_gtfs_tram import build_gtfs_tram_zip
from test_compact import route

OUT = HERE.parent.parent / "src" / "services" / "fixtures" / "compact-fixture.json"


def cases() -> list[dict]:
    built = gtfs.build(build_gtfs_tram_zip(), date(2026, 11, 29), date(2027, 1, 30))
    routes = [route(), route(calendars={"WK": ["2026-12-31", "2027-01-01", "2027-01-03"]}),
              route(calendars={"WK": ["2026-12-08", "2026-12-07"]}),
              *({"id": r["id"], "title": r["title"], "tables": r["tables"]} for r in built)]
    return [{"plain": r, "compact": compact.pack(r)} for r in routes]


if __name__ == "__main__":
    OUT.write_text(json.dumps(cases(), indent=1) + "\n")
    print(f"wrote {OUT}")
