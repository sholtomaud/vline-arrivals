"""Convert Victoria's GTFS Schedule feed into the app's timetable JSON.

The Department of Transport and Planning publishes one weekly gtfs.zip for
all of Victoria (CC BY 4.0), with a folder per mode. We keep:

  1  Regional Train (V/Line trains, including bus replacement trips)
  2  Metropolitan Train (Metro, an optional pack the app downloads only when
     a trip needs it: first and last mile)
  5  Regional Coach (V/Line coaches)

Each folder may hold the GTFS text files directly or a nested
google_transit.zip; both are handled. The output uses the same shape as the
PDF parser (see AGENTS.md), with two additions: a table's `calendars` maps a
GTFS service_id to the dates it runs, and each service names its calendar
in `cal`. One file is written per route.
"""

from __future__ import annotations

import csv
import io
import json
import math
import re
import zipfile
from datetime import date, timedelta

FOLDERS = {"1": "TRAIN", "2": "METRO", "3": "TRAM", "4": "BUS", "5": "COACH"}
# Folders the app downloads only when asked for (see AGENTS.md, "Packs").
PACKS = {"2": "metro", "3": "tram", "4": "bus"}
# Folders of local stops, named by their corner rather than the town.
LOCAL = {"3", "4"}
# Packs that run so often their timetables are kept to fewer days ahead (the
# weekly update keeps them current): nine weeks of trams is too much for a phone.
PACK_DAYS = {"tram": 14}
# Route titles name the mode, except V/Line's own trains.
SUFFIX = {"COACH": " (coach)", "METRO": " (Metro)", "TRAM": " (tram)", "BUS": " (bus)"}
# Cleaned names that still look odd, with the stop name they came from (for the scraper check).
ODD_NAMES: dict[str, str] = {}
WEEKDAY_COLUMNS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


def has_place(name: str) -> bool:
    """Does a GTFS stop name say where it is (a station, or a town in brackets)?"""
    return bool(re.search(r"\(([^)]*)\)\s*$", name) or re.search(r"\b(station|stn)\b", name, re.I))


# The last word of a street name ('Royal Pde', 'Frankston-Dandenong Rd').
STREET = re.compile(r"\b(St|Rd|Ave?|Dr|Hwy|Pde|Cres|Bvd|Blvd|Ct|Pl|Gr|Tce|Way|La|Lane|Cl|Esp|Fwy|Cct|Sq|Pkwy)$")


def clean_stop_name(name: str, local: bool = False) -> str:
    """The place a stop is in, as people name it.

    Stations keep their station name: 'Southern Cross Railway Station
    (Melbourne City)' -> 'Southern Cross'; a coach bay at a station,
    'Ballarat Railway Station/Lydiard St North (Ballarat Central)' ->
    'Ballarat'. Other coach stops are named 'Street/Cross Street (Town)', so
    they take the town: 'High St/Hume Hwy (Wodonga)' -> 'Wodonga'. Local
    stops (trams, buses: `local`) keep their corner, since a suburb has many:
    'Station St/Main Rd (Ringwood)' -> 'Station St/Main Rd, Ringwood'.
    """
    # Tram stops lead with their stop number: '138-Acland St/Carlisle St (St Kilda)'.
    # Others end with their stop code: 'Acland St #139', 'Olympic Boulevard #7D'.
    name = re.sub(r"\s*#\s*\w+$", "", name)
    numbered = re.match(r"^[A-Za-z]?\d{1,3}[A-Za-z]?-(?=[A-Za-z])", name)
    if numbered:
        name = name[numbered.end():]
    # 'Opp 690 Creswick Rd': the street. '(GAEP)': an abbreviation, not a town.
    name = re.sub(r"^(opp|near|nr|cnr)\.?\s+\d+[A-Za-z]?(?:-\d+[A-Za-z]?)?\s+", "", name, flags=re.I)
    name = re.sub(r"\s*\([A-Z]{2,8}\)(?=\s*/)", "", name)
    bracket = re.search(r"\(([^)]*)\)\s*$", name)
    town = bracket[1].strip() if bracket else None
    base = re.sub(r"\s*\([^)]*\)\s*$", "", name).strip()
    # Other networks name the platform too: "Roma Street station, platform 6", "Perth Stn Platform 7".
    base = re.sub(r",?\s+platform\s+\w+$", "", base, flags=re.I)
    parts = [p.strip() for p in re.split(r"\s*/\s*", base) if p.strip()]
    # 'Ringwood Railway Station', 'Roma Street station', 'Perth Stn', not 'Station St'.
    station = next((p for p in parts if re.search(r"\b(railway|train)\s+(station|stn)\b|\bstn\b|\bstation$",
                                                  p, re.I)), None)
    if station:
        n = re.sub(r"\s+(railway|train|coach)\s+(station|stop|terminal)$", "", station, flags=re.I)
        # Anything after "Stn" is the operator's note: "Brunswick Junction Stn Transwa Brunswick Junction".
        n = re.sub(r"\s+(station|stn)\b.*$", "", n, flags=re.I)
    elif (numbered or local) and town:
        # A suburb has many tram and bus stops, so the corner names the place.
        n = f"{base}, {town}"
    elif town:
        n = town
    elif local and len(parts) > 1 and STREET.search(parts[0]):
        # A corner with no suburb: both streets ('College Cres/Royal Pde').
        n = "/".join(parts)
    else:
        # Prefer a part without numbers: 'MCG Gates 4-7/John Cain Arena' -> 'John Cain Arena'.
        n = next((p for p in parts if not re.search(r"\d", p)), parts[0]) if parts else name
        # An address with no town ('85 Franklin St'): the street is the best name there is.
        n = re.sub(r"^\d+[A-Za-z]?(?:-\d+[A-Za-z]?)?\s+", "", n)
    n = re.sub(r"\s+", " ", n).strip(" -")
    return n or name.strip()


def norm(name: str) -> str:
    """The same matching key as the app's norm() in eta-service.ts."""
    return re.sub(r"[^a-z]", "", re.sub(r"\s+station$", "", name.lower()))


def minutes(hhmmss: str) -> int | None:
    m = re.match(r"^\s*(\d{1,3}):(\d{2})(?::\d{2})?\s*$", hhmmss or "")
    return int(m[1]) * 60 + int(m[2]) if m else None


class Feed:
    """The text files of one GTFS feed (one mode folder)."""

    def __init__(self, files: dict[str, bytes]):
        self.files = files

    def rows(self, name: str):
        """The file's rows as dicts. Column names and values are trimmed: some
        feeds pad them ("trip_id, stop_id")."""
        data = self.files.get(name)
        if data is None:
            return iter(())
        reader = csv.reader(io.TextIOWrapper(io.BytesIO(data), encoding="utf-8-sig"))
        header = [h.strip() for h in next(reader, [])]
        return (dict(zip(header, (v.strip() for v in row))) for row in reader if row)


def open_folders(zip_bytes: bytes, folders=FOLDERS) -> dict[str, Feed]:
    """The feeds for the wanted mode folders, nested zip or not."""
    outer = zipfile.ZipFile(io.BytesIO(zip_bytes))
    names = outer.namelist()
    feeds = {}
    for folder in folders:
        prefix = f"{folder}/"
        members = [n for n in names if n.startswith(prefix) and not n.endswith("/")]
        nested = [n for n in members if n.lower().endswith(".zip")]
        if nested:
            inner = zipfile.ZipFile(io.BytesIO(outer.read(nested[0])))
            files = {n.rsplit("/", 1)[-1]: inner.read(n) for n in inner.namelist() if n.endswith(".txt")}
        else:
            files = {n.rsplit("/", 1)[-1]: outer.read(n) for n in members if n.endswith(".txt")}
        if files:
            feeds[folder] = Feed(files)
    return feeds


def service_dates(feed: Feed, start: date, end: date) -> dict[str, list[str]]:
    """GTFS calendar + calendar_dates, expanded to ISO dates within [start, end]."""
    out: dict[str, set[date]] = {}
    for r in feed.rows("calendar.txt"):
        a = max(start, date.fromisoformat(_iso(r["start_date"])))
        b = min(end, date.fromisoformat(_iso(r["end_date"])))
        days = {i for i, col in enumerate(WEEKDAY_COLUMNS) if r.get(col, "0").strip() == "1"}
        dates = out.setdefault(r["service_id"], set())
        d = a
        while d <= b:
            if d.weekday() in days:
                dates.add(d)
            d += timedelta(days=1)
    for r in feed.rows("calendar_dates.txt"):
        d = date.fromisoformat(_iso(r["date"]))
        if not start <= d <= end:
            continue
        dates = out.setdefault(r["service_id"], set())
        if r["exception_type"].strip() == "1":
            dates.add(d)
        elif r["exception_type"].strip() == "2":
            dates.discard(d)
    return {sid: sorted(x.isoformat() for x in ds) for sid, ds in out.items() if ds}


def _iso(yyyymmdd: str) -> str:
    s = yyyymmdd.strip()
    return f"{s[:4]}-{s[4:6]}-{s[6:8]}"


def _coords(row: dict) -> tuple[float, float] | None:
    try:
        return float(row["stop_lat"]), float(row["stop_lon"])
    except (KeyError, TypeError, ValueError):
        return None


def _km(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat = math.radians((a[0] + b[0]) / 2)
    return 111.2 * math.hypot(a[0] - b[0], (a[1] - b[1]) * math.cos(lat))


class Places:
    """Names stops so that one name means one place.

    Stops keep their cleaned name (a station, a town, or a landmark such as
    'General Store'). When the same name is used by stops more than
    `cluster_km` apart, each group gets the nearest station or town as a
    qualifier ('General Store, Nathalia' and 'General Store, Goroke'), so a
    journey can never change between two different places that share a name.
    Bays at one station or stop stay one place.
    """

    def __init__(self, feeds: dict[str, Feed], cluster_km: float = 3.0):
        rows = {(folder, r["stop_id"]): r for folder, feed in feeds.items() for r in feed.rows("stops.txt")}
        named = [(w, clean_stop_name(r["stop_name"], key[0] in LOCAL)) for key, r in rows.items()
                 if has_place(r["stop_name"]) and (w := _coords(r))]
        by_name: dict[str, list[tuple[tuple[str, str], tuple[float, float]]]] = {}
        self.names: dict[tuple[str, str], str] = {}
        for key, r in rows.items():
            clean = clean_stop_name(r.get("stop_name", key[1]), key[0] in LOCAL)
            self.names[key] = clean
            where = _coords(r)
            if where:
                by_name.setdefault(clean, []).append((key, where))
        for clean, stops in by_name.items():
            clusters = _cluster([w for _, w in stops], cluster_km)
            if len(set(clusters)) < 2:
                continue
            centres: dict[int, list[tuple[float, float]]] = {}
            for (_, w), c in zip(stops, clusters):
                centres.setdefault(c, []).append(w)
            label = {}
            for c, ws in centres.items():
                mid = (sum(x for x, _ in ws) / len(ws), sum(y for _, y in ws) / len(ws))
                refs = [(_km(mid, p), n) for p, n in named if norm(n) != norm(clean)]
                label[c] = f"{clean}, {min(refs)[1]}" if refs else clean
            if len(set(label.values())) < len(label):  # two groups nearest the same town
                label = {c: f"{n} {chr(65 + i)}" for i, (c, n) in enumerate(sorted(label.items()))}
            for (key, _), c in zip(stops, clusters):
                self.names[key] = label[c]

    def name(self, folder: str, stop_id: str, row: dict) -> str:
        return self.names.get((folder, stop_id)) or clean_stop_name(row.get("stop_name", stop_id), folder in LOCAL)


def _cluster(points: list[tuple[float, float]], km: float) -> list[int]:
    """Single-link clusters: points within `km` of each other share a cluster number."""
    parent = list(range(len(points)))

    def root(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    order = sorted(range(len(points)), key=lambda i: points[i])
    for n, i in enumerate(order):
        for j in order[n + 1:]:
            if points[j][0] - points[i][0] > km / 111.0:
                break
            if _km(points[i], points[j]) <= km:
                parent[root(j)] = root(i)
    return [root(i) for i in range(len(points))]


def build_routes(feed: Feed, mode: str, start: date, end: date, places: Places | None = None,
                 folder: str = "_", route_types: set[str] | None = None) -> list[dict]:
    """One timetable per route: {route_id, title, tables}; only `route_types` if given."""
    calendars = service_dates(feed, start, end)
    stops = {r["stop_id"]: r for r in feed.rows("stops.txt")}
    places = places or Places({folder: feed})

    def stop_name(stop_id: str) -> str:
        s = stops.get(stop_id, {})
        parent_id = s.get("parent_station") or ""
        key = parent_id if parent_id in stops else stop_id
        row = stops.get(key) or {"stop_name": stop_id}
        clean = places.name(folder, key, row)
        if re.search(r"\d", clean) or len(clean) > 40:
            ODD_NAMES[clean] = row.get("stop_name", stop_id)
        return clean

    def is_replacement(stop_id: str) -> bool:
        return (stops.get(stop_id, {}).get("platform_code") or "").strip().upper() == "R-BUS"

    routes = {r["route_id"]: r for r in feed.rows("routes.txt")}
    trips = {}
    for r in feed.rows("trips.txt"):
        if r["service_id"] not in calendars:
            continue
        if route_types and (routes.get(r["route_id"], {}).get("route_type") or "").strip() not in route_types:
            continue
        trips[r["trip_id"]] = r
    times: dict[str, list[dict]] = {}
    for r in feed.rows("stop_times.txt"):
        if r["trip_id"] in trips:
            times.setdefault(r["trip_id"], []).append(r)

    by_route: dict[str, dict] = {}
    for trip_id, rows in times.items():
        trip = trips[trip_id]
        rows.sort(key=lambda r: int(r["stop_sequence"]))
        route = routes.get(trip["route_id"], {})
        out = by_route.setdefault(trip["route_id"], {
            "route_id": trip["route_id"],
            "title": (route.get("route_long_name") or route.get("route_short_name") or trip["route_id"]).strip(),
            "tables": {},
        })
        direction = trip.get("direction_id") or "0"
        table = out["tables"].setdefault(direction, {
            "direction": None, "dayLabel": "GTFS calendar",
            "days": {"weekdays": list(range(7)), "publicHolidays": False, "dates": []},
            "stations": [], "coords": [], "services": [], "calendars": {},
        })
        stops_out: list[list] = []
        replacement = False
        for r in rows:
            pickup = (r.get("pickup_type") or "0").strip()
            dropoff = (r.get("drop_off_type") or "0").strip()
            no_pickup, no_dropoff = pickup == "1", dropoff == "1"
            if no_pickup and no_dropoff:
                continue
            arr, dep = minutes(r.get("arrival_time")), minutes(r.get("departure_time"))
            if arr is None and dep is None:
                continue
            arr = arr if arr is not None else dep
            dep = dep if dep is not None else arr
            name = stop_name(r["stop_id"])
            replacement = replacement or is_replacement(r["stop_id"])
            if name not in table["stations"]:
                table["stations"].append(name)
                table["coords"].append(None)
            idx = table["stations"].index(name)
            if table["coords"][idx] is None:
                where = _coords(stops.get(r["stop_id"], {}))
                table["coords"][idx] = [round(where[0], 5), round(where[1], 5)] if where else None
            # d: set down only, u: pick up only, b: phone or book ahead to board (GTFS 2/3).
            flag = "d" if no_pickup else "u" if no_dropoff else ""
            if not no_pickup and pickup in ("2", "3"):
                flag = "b"
            platform = (stops.get(r["stop_id"], {}).get("platform_code") or "").strip()
            if stops_out and stops_out[-1][0] == idx:
                # Two stops in the same town (coach bays): one stop, first arrival, last departure.
                stops_out[-1][2] = dep
                if stops_out[-1][3] != flag:
                    stops_out[-1][3] = ""
                continue
            stop = [idx, arr, dep, flag]
            if platform and platform.upper() != "R-BUS":
                stop.append(platform)
            stops_out.append(stop)
        if len(stops_out) < 2:
            continue
        first, last = table["stations"][stops_out[0][0]], table["stations"][stops_out[-1][0]]
        table["direction"] = table["direction"] or {"from": first, "to": last, "via": None}
        sid = trip["service_id"]
        table["calendars"][sid] = calendars[sid]
        table["services"].append({
            "mode": "COACH" if replacement or mode == "COACH" else mode if mode in ("TRAM", "BUS") else "TRAIN",
            "note": None if not replacement or mode == "COACH"
            else "Replacement bus" if mode in ("METRO", "TRAM", "BUS") else "Replacement coach",
            "cal": sid,
            "stops": stops_out,
        })
    result = []
    for r in by_route.values():
        tables = [t for t in r["tables"].values() if t["services"]]
        for t in tables:
            t["services"].sort(key=lambda s: s["stops"][0][2] if s["stops"][0][2] is not None else 0)
        if tables:
            result.append({"route_id": r["route_id"], "title": r["title"], "tables": tables})
    return result


def build(zip_bytes: bytes, start: date, end: date) -> list[dict]:
    """Routes for every wanted folder: [{id, title, mode, tables, stations}]."""
    out = []
    feeds = open_folders(zip_bytes)
    places = Places(feeds)
    for folder, feed in feeds.items():
        mode = FOLDERS[folder]
        days = PACK_DAYS.get(PACKS.get(folder, ""))
        until = min(end, start + timedelta(days=days + 1)) if days else end  # start is yesterday
        for route in build_routes(feed, mode, start, until, places, folder):
            rid = re.sub(r"[^A-Za-z0-9_-]+", "-", route["route_id"]).strip("-")
            stations = sorted({s for t in route["tables"] for s in t["stations"]})
            out.append({
                "id": f"gtfs-{folder}-{rid}",
                "title": route["title"] + SUFFIX.get(mode, ""),
                "mode": mode,
                **({"pack": PACKS[folder]} if folder in PACKS else {}),
                "tables": route["tables"],
                "stations": stations,
                **({"validTo": until.isoformat()} if until != end else {}),
            })
    return out


def open_flat(zip_bytes: bytes) -> Feed:
    """A feed with its text files at the top of the zip (or in one nested zip)."""
    outer = zipfile.ZipFile(io.BytesIO(zip_bytes))
    names = outer.namelist()
    if not any(n.rsplit("/", 1)[-1] == "stops.txt" for n in names):
        nested = [n for n in names if n.lower().endswith(".zip")]
        if nested:
            outer = zipfile.ZipFile(io.BytesIO(outer.read(nested[0])))
            names = outer.namelist()
    return Feed({n.rsplit("/", 1)[-1]: outer.read(n) for n in names if n.endswith(".txt")})


# Rail in GTFS: 2, and the extended railway types 100-117.
RAIL = [2, *range(100, 118)]

# GTFS route_type to the app's modes (basic types, then the extended ranges).
BASIC_MODES = {0: "TRAM", 1: "METRO", 2: "TRAIN", 3: "BUS", 4: "FERRY", 5: "TRAM",
               6: "CABLE_CAR", 7: "FUNICULAR", 11: "BUS", 12: "MONORAIL"}
EXTENDED_MODES = [(100, 199, "TRAIN"), (200, 299, "COACH"), (400, 499, "METRO"),
                  (700, 899, "BUS"), (900, 999, "TRAM"), (1000, 1099, "FERRY"),
                  (1200, 1299, "FERRY"), (1300, 1399, "CABLE_CAR"), (1400, 1499, "FUNICULAR")]


def mode_for(route_type: str) -> str:
    """The app's mode for a GTFS route_type ("3" -> "BUS"); a train if unknown."""
    try:
        t = int(route_type)
    except (TypeError, ValueError):
        return "TRAIN"
    if t in BASIC_MODES:
        return BASIC_MODES[t]
    return next((m for lo, hi, m in EXTENDED_MODES if lo <= t <= hi), "TRAIN")


def build_flat(zip_bytes: bytes, start: date, end: date, region: str,
               route_types: list[int] | None = None,
               packs: dict[str, list[int]] | None = None) -> list[dict]:
    """Another network's routes (rail by default): [{id, title, mode, tables, stations}].

    `packs` maps an optional pack to its route types ({"ferry": [4]}); those
    routes are built too, named the same way, and carry `pack`.
    """
    feed = open_flat(zip_bytes)
    places = Places({"_": feed})
    pack_of = {str(t): p for p, ts in (packs or {}).items() for t in ts}
    types = {str(t) for t in (route_types or RAIL)} | set(pack_of)
    kinds = {r["route_id"]: r.get("route_type", "") for r in feed.rows("routes.txt")}
    out = []
    for route in build_routes(feed, "TRAIN", start, end, places, "_", types):
        rid = re.sub(r"[^A-Za-z0-9_-]+", "-", route["route_id"]).strip("-")
        mode = mode_for(kinds.get(route["route_id"], ""))
        # Each service is the route's mode, except replacement buses (marked by build_routes).
        for t in route["tables"]:
            for s in t["services"]:
                if not s.get("note"):
                    s["mode"] = mode
        out.append({
            "id": f"gtfs-{region}-{rid}",
            "title": route["title"],
            "mode": mode,
            **({"pack": pack_of[kind]} if (kind := kinds.get(route["route_id"], "").strip()) in pack_of else {}),
            "tables": route["tables"],
            "stations": sorted({s for t in route["tables"] for s in t["stations"]}),
        })
    return out


def gtfs_departures(tables: list[dict], day: str) -> set[tuple[str, int]]:
    """(station key, departure) for every boardable stop running on `day`."""
    out = set()
    for t in tables:
        cals = t.get("calendars", {})
        for s in t["services"]:
            if s.get("cal") and day not in cals.get(s["cal"], []):
                continue
            for idx, _arr, dep, flag, *_platform in s["stops"]:
                if dep is not None and flag != "d":
                    out.add((norm(t["stations"][idx]), dep))
    return out


def pdf_covered(pdf_tables: list[dict], gtfs_tables: list[dict], days: list[str]) -> float | None:
    """Share of a temporary PDF's departures (on `days`) already in GTFS.

    Compares each PDF service's first departure (station and minute, give or
    take one) with GTFS on the same day. None when there's nothing to compare.
    """
    gtfs_names = {norm(s) for t in gtfs_tables for s in t["stations"]}
    matched = total = 0
    for day in days:
        known = gtfs_departures(gtfs_tables, day)
        weekday = date.fromisoformat(day).weekday()
        for t in pdf_tables:
            for s in t["services"]:
                d = s.get("days") or t["days"]
                runs = day in d["dates"] if d["dates"] else weekday in d["weekdays"]
                if not runs:
                    continue
                first = next((st for st in s["stops"] if st[2] is not None and st[3] != "d"), None)
                if not first or norm(t["stations"][first[0]]) not in gtfs_names:
                    continue
                total += 1
                key = norm(t["stations"][first[0]])
                if any((key, first[2] + k) in known for k in (-1, 0, 1)):
                    matched += 1
    return matched / total if total >= 5 else None


def write_route(path, entry: dict) -> str:
    body = json.dumps({"id": entry["id"], "title": entry["title"], "tables": entry["tables"]}, separators=(",", ":"))
    path.write_text(body)
    import hashlib
    return hashlib.sha256(body.encode()).hexdigest()
