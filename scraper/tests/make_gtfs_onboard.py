"""A small GTFS feed for the on-the-train features: station coordinates
(approximately real, Southern Cross to Wendouree), a platform number, and a
coach that must be booked (pickup_type 2).

Trains, weekdays: the 17:38 and 17:58 Southern Cross - Wendouree.
Coach, daily: Ballarat 19:10 (book ahead) - Daylesford 20:00.
"""

from make_gtfs import _csv, _zip

STATIONS = [  # id, name, lat, lon, platform
    ("SC", "Southern Cross Railway Station (Melbourne City)", -37.8184, 144.9525, "8"),
    ("FY", "Footscray Railway Station (Footscray)", -37.8013, 144.9030, "1"),
    ("SUN", "Sunshine Railway Station (Sunshine)", -37.7885, 144.8329, ""),
    ("MEL", "Melton Railway Station (Melton South)", -37.7036, 144.5728, ""),
    ("BM", "Bacchus Marsh Railway Station (Maddingley)", -37.6875, 144.4385, ""),
    ("BAN", "Ballan Railway Station (Ballan)", -37.6000, 144.2266, ""),
    ("BAL", "Ballarat Railway Station (Ballarat Central)", -37.5590, 143.8594, "1"),
    ("WEN", "Wendouree Railway Station (Wendouree)", -37.5378, 143.8236, ""),
]
# Minutes after 17:38 for the 17:38; the 17:58 runs 20 minutes later (+1 at Ballarat).
OFFSETS = [0, 8, 13, 30, 38, 56, 76, 85]


def _hhmm(m: int) -> str:
    return f"{m // 60:02d}:{m % 60:02d}:00"


def build_onboard_zip() -> bytes:
    stops = [["stop_id", "stop_name", "parent_station", "platform_code", "stop_lat", "stop_lon"]]
    stops += [[i, n, "", p, str(lat), str(lon)] for i, n, lat, lon, p in STATIONS]
    times = [["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type"]]
    for trip, start in (("T1", 17 * 60 + 38), ("T2", 17 * 60 + 58)):
        for seq, ((sid, *_), off) in enumerate(zip(STATIONS, OFFSETS), 1):
            t = start + off
            arr, dep = (t, t + 2) if sid == "BAL" else (t, t)
            no_dropoff = "1" if sid in ("SC", "FY", "SUN") else "0"
            no_pickup = "1" if sid == "WEN" else "0"
            times.append([trip, _hhmm(arr), _hhmm(dep), sid, str(seq), no_pickup, no_dropoff])
    train = {
        "stops.txt": stops,
        "routes.txt": [["route_id", "route_short_name", "route_long_name", "route_type"],
                       ["1-BAL", "Ballarat", "Ballarat/Wendouree - Melbourne via Melton", "2"]],
        "calendar.txt": [["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday",
                          "sunday", "start_date", "end_date"],
                         ["WK", "1", "1", "1", "1", "1", "0", "0", "20261101", "20270131"]],
        "trips.txt": [["route_id", "service_id", "trip_id", "trip_headsign", "direction_id"],
                      ["1-BAL", "WK", "T1", "Wendouree", "1"], ["1-BAL", "WK", "T2", "Wendouree", "1"]],
        "stop_times.txt": times,
    }
    coach = {
        "stops.txt": [["stop_id", "stop_name", "parent_station", "platform_code", "stop_lat", "stop_lon"],
                      ["cB", "Ballarat Railway Station/Lydiard St North (Ballarat Central)", "", "", "-37.5587",
                       "143.8590"],
                      ["cD", "Vincent St/Albert St (Daylesford)", "", "", "-37.3480", "144.1430"]],
        "routes.txt": [["route_id", "route_short_name", "route_long_name", "route_type"],
                       ["5-DAY", "", "Ballarat - Daylesford", "3"]],
        "calendar.txt": [["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday",
                          "sunday", "start_date", "end_date"],
                         ["D", "1", "1", "1", "1", "1", "1", "1", "20261101", "20270131"]],
        "trips.txt": [["route_id", "service_id", "trip_id", "trip_headsign", "direction_id"],
                      ["5-DAY", "D", "C1", "Daylesford", "0"]],
        "stop_times.txt": [["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type",
                            "drop_off_type"],
                           ["C1", "19:10:00", "19:10:00", "cB", "1", "2", "1"],
                           ["C1", "20:00:00", "20:00:00", "cD", "2", "1", "0"]],
    }
    files = {"1/google_transit.zip": _zip({n: _csv(r) for n, r in train.items()})}
    files.update({f"5/{n}": _csv(r) for n, r in coach.items()})
    return _zip(files)
