"""The test feed (make_gtfs.py) with a tram route in folder 3.

Route 96, weekdays: St Kilda Beach 17:00, Acland St/Carlisle St, Southern
Cross (the stop by the station), Flinders St. Tram stops are named
'<stop number>-<street>/<cross street> (<suburb>)'; the stop at Southern
Cross names the station, so a trip can change there to V/Line. The 17:30 is
replaced by a bus (platform R-Bus).
"""

import io
import zipfile

from make_gtfs import WEEKDAYS, _csv, _zip, build_gtfs_zip

TRAM = {
    "stops.txt": [
        ["stop_id", "stop_name", "parent_station", "platform_code", "stop_lat", "stop_lon"],
        ["t145", "145-St Kilda Beach/Acland St (St Kilda)", "", "", "-37.8679", "144.9771"],
        ["t138", "138-Acland St/Carlisle St (St Kilda)", "", "", "-37.8700", "144.9805"],
        ["t8", "8-Southern Cross Railway Station/Spencer St (Melbourne City)", "", "", "-37.8180", "144.9530"],
        ["tD1", "D1-Flinders St Railway Station/Swanston St (Melbourne City)", "", "", "-37.8175", "144.9668"],
        ["r145", "145-St Kilda Beach/Acland St (St Kilda)", "", "R-Bus", "-37.8679", "144.9771"],
        ["r8", "8-Southern Cross Railway Station/Spencer St (Melbourne City)", "", "R-Bus", "-37.8180", "144.9530"],
    ],
    "routes.txt": [
        ["route_id", "route_short_name", "route_long_name", "route_type"],
        ["3-96", "96", "St Kilda Beach - East Brunswick", "0"],
    ],
    "calendar.txt": [
        ["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
         "start_date", "end_date"],
        ["TWK", *WEEKDAYS, "20261123", "20261231"],
    ],
    "trips.txt": [
        ["route_id", "service_id", "trip_id", "trip_headsign", "direction_id"],
        ["3-96", "TWK", "T1", "East Brunswick", "1"],
        ["3-96", "TWK", "T2", "East Brunswick", "1"],
    ],
    "stop_times.txt": [
        ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type"],
        ["T1", "17:00:00", "17:00:00", "t145", "1", "0", "0"],
        ["T1", "17:02:00", "17:02:00", "t138", "2", "0", "0"],
        ["T1", "17:20:00", "17:20:00", "t8", "3", "0", "0"],
        ["T1", "17:26:00", "17:26:00", "tD1", "4", "0", "0"],
        ["T2", "17:30:00", "17:30:00", "r145", "1", "0", "0"],
        ["T2", "17:55:00", "17:55:00", "r8", "2", "0", "0"],
    ],
}


def build_gtfs_tram_zip() -> bytes:
    """The usual test feed, plus route 96 in folder 3 (nested zip)."""
    base = zipfile.ZipFile(io.BytesIO(build_gtfs_zip()))
    files = {n: base.read(n) for n in base.namelist()}
    files["3/google_transit.zip"] = _zip({name: _csv(rows) for name, rows in TRAM.items()})
    return _zip(files)
