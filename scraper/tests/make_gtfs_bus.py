"""The test feed (make_gtfs.py) with a bus route in folder 4.

Route 901, weekdays every 30 minutes from 06:00: Station St/Main Rd
(Ringwood), Ringwood station, Maroondah Hwy/Wantirna Rd (Ringwood). Bus
stops are named like coach stops, '<street>/<cross street> (<suburb>)'.
"""

import io
import zipfile

from make_gtfs import WEEKDAYS, _csv, _zip, build_gtfs_zip

BUS = {
    "stops.txt": [
        ["stop_id", "stop_name", "parent_station", "platform_code", "stop_lat", "stop_lon"],
        ["b1", "Station St/Main Rd (Ringwood)", "", "", "-37.8150", "145.2270"],
        ["b2", "Ringwood Railway Station/Maroondah Hwy (Ringwood)", "", "", "-37.8158", "145.2290"],
        ["b3", "Maroondah Hwy/Wantirna Rd (Ringwood)", "", "", "-37.8130", "145.2350"],
    ],
    "routes.txt": [
        ["route_id", "route_short_name", "route_long_name", "route_type"],
        ["4-901", "901", "Frankston - Melbourne Airport", "3"],
    ],
    "calendar.txt": [
        ["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
         "start_date", "end_date"],
        ["BWK", *WEEKDAYS, "20261123", "20261231"],
    ],
    "trips.txt": [["route_id", "service_id", "trip_id", "trip_headsign", "direction_id"]]
    + [["4-901", "BWK", f"B{k}", "Melbourne Airport", "0"] for k in range(4)],
    "stop_times.txt": [["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence",
                        "pickup_type", "drop_off_type"]]
    + [[f"B{k}", f"{6 + k // 2:02d}:{30 * (k % 2) + m:02d}:00", f"{6 + k // 2:02d}:{30 * (k % 2) + m:02d}:00",
        stop, str(i + 1), "0", "0"]
       for k in range(4) for i, (stop, m) in enumerate([("b1", 0), ("b2", 3), ("b3", 8)])],
}


def build_gtfs_bus_zip() -> bytes:
    """The usual test feed, plus route 901 in folder 4 (nested zip)."""
    base = zipfile.ZipFile(io.BytesIO(build_gtfs_zip()))
    files = {n: base.read(n) for n in base.namelist()}
    files["4/google_transit.zip"] = _zip({name: _csv(rows) for name, rows in BUS.items()})
    return _zip(files)
