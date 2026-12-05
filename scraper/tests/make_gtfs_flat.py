"""A small flat GTFS feed (text files at the top of the zip), like the ones
most networks publish: two rail lines and a bus route that must be left out.

Stop names follow South East Queensland's ("Roma Street station, platform
6", with a parent station) and Perth's ("Perth Stn Platform 7").
"""

from make_gtfs import _csv, _zip

FLAT = {
    "stops.txt": [
        ["stop_id", "stop_name", "parent_station", "platform_code", "location_type", "stop_lat", "stop_lon"],
        ["pRS", "Roma Street station", "", "", "1", "-27.4660", "153.0190"],
        ["RS6", "Roma Street station, platform 6", "pRS", "6", "0", "-27.4660", "153.0190"],
        ["pIP", "Ipswich station", "", "", "1", "-27.6150", "152.7600"],
        ["IP1", "Ipswich station, platform 1", "pIP", "1", "0", "-27.6150", "152.7600"],
        ["PS7", "Perth Stn Platform 7", "", "7", "0", "-31.9510", "115.8600"],
        ["JS", "Joondalup Stn", "", "", "0", "-31.7450", "115.7660"],
        ["B1", "Adelaide St stop 45", "", "", "0", "-27.4680", "153.0270"],
        ["B2", "Queen St bus station", "", "", "0", "-27.4690", "153.0240"],
    ],
    "routes.txt": [
        ["route_id", "route_short_name", "route_long_name", "route_type"],
        ["IPRS", "IPRS", "Ipswich - Roma Street", "2"],
        ["JND", "JND", "Joondalup Line", "2"],
        ["60", "60", "Cultural Centre - Fortitude Valley", "3"],
    ],
    "calendar.txt": [
        ["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
         "start_date", "end_date"],
        ["WD", "1", "1", "1", "1", "1", "0", "0", "20261123", "20261231"],
    ],
    "trips.txt": [
        ["route_id", "service_id", "trip_id", "trip_headsign", "direction_id"],
        ["IPRS", "WD", "Q1", "Roma Street", "0"],
        ["JND", "WD", "P1", "Joondalup", "0"],
        ["60", "WD", "BUS1", "Fortitude Valley", "0"],
    ],
    "stop_times.txt": [
        ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence"],
        ["Q1", "07:10:00", "07:10:00", "IP1", "1"],
        ["Q1", "07:58:00", "07:58:00", "RS6", "2"],
        ["P1", "17:00:00", "17:00:00", "PS7", "1"],
        ["P1", "17:26:00", "17:26:00", "JS", "2"],
        ["BUS1", "08:00:00", "08:00:00", "B1", "1"],
        ["BUS1", "08:10:00", "08:10:00", "B2", "2"],
    ],
}


def build_flat_zip() -> bytes:
    return _zip({name: _csv(rows) for name, rows in FLAT.items()})
