#!/usr/bin/env python3
"""Draft a new region for src/regions.json from an open GTFS feed.

    python scraper/new_region.py URL --id bne --name "Brisbane" [--short ..]
        [--abbr ..] [--write]

It downloads the feed (refusing one that needs an API key) and works out
what it can from the feed itself:
- the time zone (agency.txt), and the country from the system's time zone
  tables (/usr/share/zoneinfo/zone.tab and iso3166.tab)
- the network's name (the agencies running its trains)
- the modes it has, and keeps its rail (or, with none, every mode)
- the area: the stops of the kept routes, with 0.1 degrees of margin

The credit line is left as CREDIT_TODO: read the feed's licence and write
it in the licence's own words. A test refuses a published region without
one. Then open a PR: the scraper check builds the region and reports its
station names and size.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import urllib.request
from collections import Counter
from pathlib import Path
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).parent))
import gtfs

REGIONS = Path(__file__).resolve().parent.parent / "src" / "regions.json"
ZONES = Path("/usr/share/zoneinfo")
CREDIT_TODO = "TODO: credit the timetables in the words their licence asks for"
LABELS = {"TRAIN": "Train stations", "METRO": "Metro stations", "TRAM": "Tram stops",
          "BUS": "Bus stops", "COACH": "Coach stops", "FERRY": "Ferry wharves"}


def download(url: str, opener=None) -> bytes:
    """The feed's zip; a feed that needs an API key is refused."""
    opener = opener or (lambda u: urllib.request.urlopen(
        urllib.request.Request(u, headers={"User-Agent": "arrivals-new-region"}), timeout=120))
    try:
        with opener(url) as res:
            return res.read()
    except HTTPError as exc:
        if exc.code in (401, 403):
            raise SystemExit(f"{url} answered {exc.code}: it needs an API key or sign-in, "
                             "and only open feeds are used.") from exc
        raise SystemExit(f"{url} answered {exc.code}") from exc


def inspect(zip_bytes: bytes) -> dict:
    """The feed's time zone, agencies running it and how many routes of each mode."""
    feed = gtfs.open_flat(zip_bytes)
    agencies = list(feed.rows("agency.txt"))
    routes = list(feed.rows("routes.txt"))
    return {
        "timezone": next((a.get("agency_timezone") for a in agencies if a.get("agency_timezone")), None),
        "agencies": [a.get("agency_name", "") for a in agencies if a.get("agency_name")],
        "modes": dict(Counter(gtfs.mode_for(r.get("route_type", "")) for r in routes)),
    }


def country_of(timezone: str) -> tuple[str, str] | None:
    """("AU", "Australia") for "Australia/Brisbane", from the system's tables."""
    try:
        code = next(line.split("\t")[0] for line in (ZONES / "zone.tab").read_text().splitlines()
                    if not line.startswith("#") and line.split("\t")[2:3] == [timezone])
        name = next(line.split("\t")[1] for line in (ZONES / "iso3166.tab").read_text().splitlines()
                    if line.startswith(code + "\t"))
        return code, name
    except (OSError, StopIteration, IndexError):
        return None


def draft(zip_bytes: bytes, url: str, rid: str, name: str, short: str | None = None,
          abbr: str | None = None) -> dict:
    feed = gtfs.open_flat(zip_bytes)
    info = inspect(zip_bytes)
    routes = list(feed.rows("routes.txt"))
    rail = sorted({int(r["route_type"]) for r in routes
                   if r.get("route_type", "").strip().isdigit() and gtfs.mode_for(r["route_type"]) == "TRAIN"})
    types = rail or sorted({int(r["route_type"]) for r in routes if r.get("route_type", "").strip().isdigit()})
    kept = {r["route_id"] for r in routes if r.get("route_type", "").strip().isdigit()
            and int(r["route_type"]) in types}
    agency_of = {r["route_id"]: r.get("agency_id", "") for r in routes}
    agencies = {a.get("agency_id", ""): a.get("agency_name", "") for a in feed.rows("agency.txt")}
    trips = {t["trip_id"] for t in feed.rows("trips.txt") if t["route_id"] in kept}
    used = {s["stop_id"] for s in feed.rows("stop_times.txt") if s["trip_id"] in trips}
    points = [(float(s["stop_lat"]), float(s["stop_lon"])) for s in feed.rows("stops.txt")
              if s["stop_id"] in used and s.get("stop_lat") and s.get("stop_lon")]
    if not points:
        raise SystemExit("The feed has no stops for its routes.")
    lats, lons = [p[0] for p in points], [p[1] for p in points]
    area = [math.floor((min(lats) - 0.1) * 10) / 10, math.floor((min(lons) - 0.1) * 10) / 10,
            math.ceil((max(lats) + 0.1) * 10) / 10, math.ceil((max(lons) + 0.1) * 10) / 10]
    tz = info["timezone"]
    if not tz:
        raise SystemExit("The feed's agency.txt gives no time zone.")
    country = country_of(tz) or ("??", "TODO: the country's name")
    network = next((agencies.get(agency_of[r]) for r in sorted(kept) if agencies.get(agency_of[r])),
                   info["agencies"][0] if info["agencies"] else name)
    modes = sorted({gtfs.mode_for(str(t)) for t in types})
    return {
        "id": rid,
        "country": country[0],
        "countryName": country[1],
        "abbr": abbr or short or name,
        "name": name,
        "short": short or name,
        "network": network,
        "timezone": tz,
        "area": area,
        "data": f"data/regions/{rid}/",
        "gtfs": url,
        "routeTypes": types,
        "labels": {m.title().replace("_", " "): LABELS.get(m, "Stops") for m in modes},
        "credit": CREDIT_TODO,
    }


def add(path: Path, entry: dict) -> None:
    """Appends the entry to regions.json (2-space JSON, as the file is kept)."""
    data = json.loads(path.read_text())
    if any(r["id"] == entry["id"] for r in data["regions"]):
        raise SystemExit(f"There's already a region {entry['id']!r}.")
    data["regions"].append(entry)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("url", help="the GTFS zip (open: no API key)")
    ap.add_argument("--id", required=True, help="short id, letters only, e.g. bne")
    ap.add_argument("--name", required=True, help='full name, e.g. "South East Queensland"')
    ap.add_argument("--short", help='for lists, e.g. "SE Queensland"')
    ap.add_argument("--abbr", help='for the header, e.g. "SE Qld"')
    ap.add_argument("--write", action="store_true", help="add it to src/regions.json")
    args = ap.parse_args()
    data = download(args.url)
    info = inspect(data)
    entry = draft(data, args.url, args.id, args.name, args.short, args.abbr)
    print(f"Modes in the feed: {info['modes']}; keeping route types {entry['routeTypes']}.", file=sys.stderr)
    print(json.dumps(entry, indent=2, ensure_ascii=False))
    if args.write:
        add(REGIONS, entry)
        print(f"Added to {REGIONS}. Now write its credit line, from the feed's licence.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
