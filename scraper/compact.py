"""Compact route files (format 2): each stopping pattern stored once.

A route file lists every service with every stop, `[station, arrive,
depart, flag, platform?]`. Trams and Metro trains run the same pattern all
day, so most of that is repetition. In format 2 each table keeps:

- `patterns`: distinct stop lists, times in minutes after the first departure;
- `kinds`: distinct [mode, note] pairs;
- `services`: [pattern, first departure, calendar id, kind];
- `calendars`: dates in order as {"from": first date, "on": "1101…"} (one
  character a day from `from`, "1" when it runs); others as they were.

`expand(pack(route)) == route`. The app does the same expansion
(src/services/compact.ts) when it loads a format 2 file.
"""

from __future__ import annotations

import hashlib
import json
from datetime import date, timedelta

FORMAT = 2


def dumps(body: dict) -> str:
    return json.dumps(body, separators=(",", ":"))


def sha256(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def _pack_dates(dates: list[str]):
    if not dates or dates != sorted(set(dates)):
        return dates
    first = date.fromisoformat(dates[0])
    on = set(dates)
    span = (date.fromisoformat(dates[-1]) - first).days + 1
    return {"from": dates[0],
            "on": "".join("1" if (first + timedelta(days=i)).isoformat() in on else "0" for i in range(span))}


def _expand_dates(value) -> list[str]:
    if isinstance(value, list):
        return value
    first = date.fromisoformat(value["from"])
    return [(first + timedelta(days=i)).isoformat() for i, c in enumerate(value["on"]) if c == "1"]


def _packable(service: dict) -> bool:
    if set(service) != {"mode", "note", "cal", "stops"} or not service["stops"]:
        return False
    return all(isinstance(s[1], int) and isinstance(s[2], int) for s in service["stops"])


def pack(route: dict) -> dict | None:
    """The route in format 2, or None if any service doesn't fit it (PDF timetables)."""
    tables = []
    for table in route["tables"]:
        if not all(_packable(s) for s in table["services"]) or "calendars" not in table:
            return None
        patterns: dict[str, int] = {}
        kinds: dict[str, int] = {}
        services = []
        for s in table["services"]:
            start = s["stops"][0][2]
            shape = [[st[0], st[1] - start, st[2] - start, *st[3:]] for st in s["stops"]]
            p = patterns.setdefault(dumps(shape), len(patterns))
            k = kinds.setdefault(dumps([s["mode"], s["note"]]), len(kinds))
            services.append([p, start, s["cal"], k])
        out = {key: value for key, value in table.items() if key not in ("services", "calendars")}
        out["calendars"] = {sid: _pack_dates(dates) for sid, dates in table["calendars"].items()}
        out["patterns"] = [json.loads(p) for p in patterns]
        out["kinds"] = [json.loads(k) for k in kinds]
        out["services"] = services
        tables.append(out)
    return {"id": route["id"], "title": route["title"], "format": FORMAT, "tables": tables}


def expand(body: dict) -> dict:
    """Format 2 back to the plain route file."""
    tables = []
    for table in body["tables"]:
        out = {key: value for key, value in table.items() if key not in ("patterns", "kinds", "services", "calendars")}
        out["calendars"] = {sid: _expand_dates(v) for sid, v in table["calendars"].items()}
        out["services"] = []
        for p, start, cal, k in table["services"]:
            mode, note = table["kinds"][k]
            stops = [[st[0], st[1] + start, st[2] + start, *st[3:]] for st in table["patterns"][p]]
            out["services"].append({"mode": mode, "note": note, "cal": cal, "stops": stops})
        tables.append(out)
    return {"id": body["id"], "title": body["title"], "tables": tables}
