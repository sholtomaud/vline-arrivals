"""A small GTFS feed laid out like Victoria's gtfs.zip, for the tests.

Folder 1 (Regional Train) is a nested google_transit.zip, folder 5 (Regional
Coach) holds its text files directly; the real feed's layout has varied.

Trains: the 17:38 Southern Cross - Wendouree runs on weekdays, except during
works on Mon 30 Nov - Fri 4 Dec 2026, when a train runs to Ballarat and a
replacement bus (stops with platform_code R-Bus) continues to Wendouree.
Coach: Ballarat (two bays) to Apollo Bay daily, plus a late one past midnight,
and two trips that each use a stop called only "General Store", in towns
330 km apart.
"""

import csv
import io
import zipfile


def _csv(rows):
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerows(rows)
    return buf.getvalue().encode("utf-8-sig")


def _zip(files: dict[str, bytes]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name, data in files.items():
            z.writestr(name, data)
    return buf.getvalue()


WEEKDAYS = ["1", "1", "1", "1", "1", "0", "0"]
WORKS = ["20261130", "20261201", "20261202", "20261203", "20261204"]

TRAIN = {
    "stops.txt": [
        ["stop_id", "stop_name", "parent_station", "platform_code"],
        ["pSC", "Southern Cross Railway Station (Melbourne City)", "", ""],
        ["SC1", "Southern Cross Railway Station (Melbourne City)", "pSC", "1"],
        ["FY", "Footscray Railway Station (Footscray)", "", ""],
        ["BM", "Bacchus Marsh Railway Station (Maddingley)", "", ""],
        ["BAL", "Ballarat Railway Station (Ballarat Central)", "", ""],
        ["WEN", "Wendouree Railway Station (Wendouree)", "", ""],
        ["rBAL", "Ballarat Railway Station (Ballarat Central)", "", "R-Bus"],
        ["rWEN", "Wendouree Railway Station (Wendouree)", "", "R-Bus"],
    ],
    "routes.txt": [
        ["route_id", "route_short_name", "route_long_name", "route_type"],
        ["1-BAL", "Ballarat", "Ballarat - Melbourne Via Ballan", "2"],
    ],
    "calendar.txt": [
        ["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
         "start_date", "end_date"],
        ["WK", *WEEKDAYS, "20261123", "20261231"],
        ["WORKS", "0", "0", "0", "0", "0", "0", "0", "20261130", "20261204"],
    ],
    "calendar_dates.txt": [
        ["service_id", "date", "exception_type"],
        *[["WK", d, "2"] for d in WORKS],
        *[["WORKS", d, "1"] for d in WORKS],
    ],
    "trips.txt": [
        ["route_id", "service_id", "trip_id", "trip_headsign", "direction_id"],
        ["1-BAL", "WK", "T1", "Wendouree", "1"],
        ["1-BAL", "WORKS", "T2", "Ballarat", "1"],
        ["1-BAL", "WORKS", "T3", "Wendouree", "1"],
    ],
    "stop_times.txt": [
        ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type"],
        ["T1", "17:38:00", "17:38:00", "SC1", "1", "0", "1"],
        ["T1", "17:46:00", "17:46:00", "FY", "2", "0", "1"],
        ["T1", "18:16:00", "18:16:00", "BM", "3", "0", "0"],
        ["T1", "18:54:00", "18:56:00", "BAL", "4", "0", "0"],
        ["T1", "19:03:00", "19:03:00", "WEN", "5", "1", "0"],
        ["T2", "17:38:00", "17:38:00", "SC1", "1", "0", "1"],
        ["T2", "17:46:00", "17:46:00", "FY", "2", "0", "1"],
        ["T2", "18:54:00", "18:54:00", "BAL", "3", "1", "0"],
        ["T3", "19:04:00", "19:04:00", "rBAL", "1", "0", "1"],
        ["T3", "19:17:00", "19:17:00", "rWEN", "2", "1", "0"],
    ],
}

COACH = {
    "stops.txt": [
        ["stop_id", "stop_name", "parent_station", "platform_code", "stop_lat", "stop_lon"],
        ["c1", "Ballarat Railway Station/Lydiard St North (Ballarat Central)", "", "", "-37.559", "143.860"],
        ["c2", "Ballarat Railway Station/Bay 2 (Ballarat Central)", "", "", "-37.559", "143.861"],
        ["c4", "Doveton St/Mair St (Ballarat Central)", "", "", "-37.563", "143.852"],
        ["c3", "Apollo Bay/Great Ocean Rd (Apollo Bay)", "", "", "-38.757", "143.669"],
        # Two stops named only "General Store", 330 km apart: they must not become one place.
        ["c5", "Blake St/Bromley St (Nathalia)", "", "", "-36.057", "145.204"],
        ["c6", "General Store", "", "", "-36.060", "145.210"],
        ["c7", "Main St/Natimuk Rd (Goroke)", "", "", "-36.718", "141.471"],
        ["c8", "General Store", "", "", "-36.720", "141.480"],
    ],
    "routes.txt": [
        ["route_id", "route_short_name", "route_long_name", "route_type"],
        ["5-AB", "", "Ballarat - Apollo Bay", "3"],
    ],
    "calendar.txt": [
        ["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
         "start_date", "end_date"],
        ["DAILY", "1", "1", "1", "1", "1", "1", "1", "20261101", "20270131"],
    ],
    "trips.txt": [
        ["route_id", "service_id", "trip_id", "trip_headsign", "direction_id"],
        ["5-AB", "DAILY", "C1", "Apollo Bay", "0"],
        ["5-AB", "DAILY", "C2", "Apollo Bay", "0"],
        ["5-AB", "DAILY", "C3", "Nathalia", "0"],
        ["5-AB", "DAILY", "C4", "Apollo Bay", "0"],
    ],
    "stop_times.txt": [
        ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type"],
        ["C1", "10:00:00", "10:00:00", "c1", "1", "0", "0"],
        ["C1", "10:05:00", "10:05:00", "c2", "2", "0", "0"],
        ["C1", "13:00:00", "13:00:00", "c3", "3", "0", "0"],
        ["C2", "23:50:00", "23:50:00", "c1", "1", "0", "0"],
        ["C2", "26:40:00", "26:40:00", "c3", "2", "0", "0"],
        ["C3", "07:00:00", "07:00:00", "c1", "1", "0", "0"],
        ["C3", "09:00:00", "09:00:00", "c6", "2", "0", "0"],
        ["C4", "09:30:00", "09:30:00", "c8", "1", "0", "0"],
        ["C4", "12:00:00", "12:00:00", "c3", "2", "0", "0"],
    ],
}


def build_gtfs_zip() -> bytes:
    train = _zip({name: _csv(rows) for name, rows in TRAIN.items()})
    files = {"1/google_transit.zip": train}
    files.update({f"5/{name}": _csv(rows) for name, rows in COACH.items()})
    files["2/stops.txt"] = _csv([["stop_id", "stop_name"], ["m1", "Flinders Street Railway Station"]])
    return _zip(files)
