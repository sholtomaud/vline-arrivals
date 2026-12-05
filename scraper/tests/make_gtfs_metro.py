"""The test feed (make_gtfs.py) with a Metro line in folder 2.

Werribee line, weekdays: Werribee 17:05 / 17:25, Footscray, Southern Cross,
Flinders Street. Its Footscray and Southern Cross have the same stop names
as V/Line's, so the app can change between them. The 17:25 is replaced by
buses (platform R-Bus) from Werribee to Footscray.
"""

import io
import zipfile

from make_gtfs import WEEKDAYS, _csv, _zip, build_gtfs_zip

METRO = {
    "stops.txt": [
        ["stop_id", "stop_name", "parent_station", "platform_code", "stop_lat", "stop_lon"],
        ["mWER", "Werribee Railway Station (Werribee)", "", "1", "-37.8994", "144.6610"],
        ["mFY", "Footscray Railway Station (Footscray)", "", "4", "-37.8010", "144.9030"],
        ["mSC", "Southern Cross Railway Station (Melbourne City)", "", "13", "-37.8184", "144.9525"],
        ["mFSS", "Flinders Street Railway Station (Melbourne City)", "", "9", "-37.8183", "144.9671"],
        ["rWER", "Werribee Railway Station (Werribee)", "", "R-Bus", "-37.8994", "144.6610"],
        ["rFY", "Footscray Railway Station (Footscray)", "", "R-Bus", "-37.8010", "144.9030"],
    ],
    "routes.txt": [
        ["route_id", "route_short_name", "route_long_name", "route_type"],
        ["2-WER", "Werribee", "Werribee", "2"],
    ],
    "calendar.txt": [
        ["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
         "start_date", "end_date"],
        ["MWK", *WEEKDAYS, "20261123", "20261231"],
    ],
    "trips.txt": [
        ["route_id", "service_id", "trip_id", "trip_headsign", "direction_id"],
        ["2-WER", "MWK", "M1", "Flinders Street", "1"],
        ["2-WER", "MWK", "M2", "Footscray", "1"],
    ],
    "stop_times.txt": [
        ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type"],
        ["M1", "17:05:00", "17:05:00", "mWER", "1", "0", "0"],
        ["M1", "17:22:00", "17:23:00", "mFY", "2", "0", "0"],
        ["M1", "17:29:00", "17:30:00", "mSC", "3", "0", "0"],
        ["M1", "17:33:00", "17:33:00", "mFSS", "4", "0", "0"],
        ["M2", "17:25:00", "17:25:00", "rWER", "1", "0", "0"],
        ["M2", "17:55:00", "17:55:00", "rFY", "2", "0", "0"],
    ],
}


def build_gtfs_metro_zip() -> bytes:
    """The usual test feed, with folder 2 replaced by the Werribee line (nested zip)."""
    base = zipfile.ZipFile(io.BytesIO(build_gtfs_zip()))
    files = {n: base.read(n) for n in base.namelist() if not n.startswith("2/")}
    files["2/google_transit.zip"] = _zip({name: _csv(rows) for name, rows in METRO.items()})
    return _zip(files)
