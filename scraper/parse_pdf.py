"""Turn a V/Line timetable PDF into structured JSON.

The parser works from word positions rather than from any one PDF's exact
layout:

* A line holding two or more TRAIN / COACH / BUS words is a table header.
  Each of those words marks a service column.
* Each later line, up to the next header, is a row: words left of the first
  column are its label (a station name, maybe ending in "arr" / "dep"), and
  words over a column are that service's value (a time such as 17.26u, a
  dash for "does not stop", or a note letter).
* The nearest line above a header naming weekdays ("Monday to Friday",
  "Saturday", ...) gives the table's days, and the nearest large
  "X to Y" heading gives its direction.

Times are minutes after midnight of the service day; a column that runs past
midnight keeps counting up (00.15 after 23.50 becomes 1455).
"""

from __future__ import annotations

import io
import re
from dataclasses import dataclass, field

import pdfplumber

SERVICE_WORDS = {"TRAIN", "COACH", "BUS"}
TIME_RE = re.compile(r"^(\d{1,2})[.:](\d{2})([a-zA-Z*]*)$")
DASH_RE = re.compile(r"^[-–—|]+$")
WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
DAY_WORD_RE = re.compile(
    r"\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekends?|daily|public holidays?)\b",
    re.I,
)
DIRECTION_RE = re.compile(r"^(?P<from>[A-Z][\w'’./& -]+?) to (?P<to>[A-Z][\w'’./& -]+?)(?: via (?P<via>.+))?$")
MONTHS = {m: i + 1 for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
DATE_RE = re.compile(r"\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b", re.I)


@dataclass
class Line:
    top: float
    words: list = field(default_factory=list)

    @property
    def text(self) -> str:
        return " ".join(w["text"] for w in sorted(self.words, key=lambda w: w["x0"]))

    @property
    def size(self) -> float:
        return max((w.get("size", 0) for w in self.words), default=0)


def group_lines(words, tolerance=2.5):
    lines: list[Line] = []
    for w in sorted(words, key=lambda w: (round(w["top"], 1), w["x0"])):
        mid = (w["top"] + w["bottom"]) / 2
        if lines and abs(lines[-1].top - mid) <= tolerance:
            lines[-1].words.append(w)
        else:
            lines.append(Line(top=mid, words=[w]))
    return lines


def parse_days(label: str, year: int | None = None) -> dict:
    """'Monday to Friday continued' -> {'weekdays': [0,1,2,3,4], ...}."""
    text = label.lower()
    days: set[int] = set()
    for a, b in re.findall(r"(\w+day)\s+(?:to|-|–)\s+(\w+day)", text):
        if a in WEEKDAYS and b in WEEKDAYS:
            i, j = WEEKDAYS.index(a), WEEKDAYS.index(b)
            days.update(range(i, j + 1) if i <= j else [*range(i, 7), *range(0, j + 1)])
    for i, name in enumerate(WEEKDAYS):
        if name in text:
            days.add(i)
    if re.search(r"\bweekends?\b", text):
        days.update([5, 6])
    if "daily" in text:
        days.update(range(7))
    dates = []
    if year:
        for d, m in DATE_RE.findall(label):
            dates.append(f"{year:04d}-{MONTHS[m.lower()[:3]]:02d}-{int(d):02d}")
    return {
        "weekdays": sorted(days) if days else list(range(7)),
        "publicHolidays": "public holiday" in text,
        "dates": dates,
    }


def to_minutes(hh: str, mm: str) -> int:
    return int(hh) * 60 + int(mm)


def clean_label(text: str) -> tuple[str, str | None]:
    """'BALLARAT arr' -> ('Ballarat', 'arr'); 'Deer Park' -> ('Deer Park', None)."""
    kind = None
    m = re.match(r"^(.*?)\s+(arr|dep)\.?$", text.strip(), re.I)
    if m:
        text, kind = m.group(1), m.group(2).lower()
    name = re.sub(r"\s+", " ", text).strip(" .")
    if name.isupper():
        name = name.title()
    return name, kind


def parse_pdf(data: bytes, year: int | None = None) -> list[dict]:
    tables: list[dict] = []
    direction = None
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        for page in pdf.pages:
            words = page.extract_words(extra_attrs=["size"], keep_blank_chars=False)
            lines = group_lines(words)
            headers = [i for i, ln in enumerate(lines)
                       if sum(w["text"].upper() in SERVICE_WORDS for w in ln.words) >= 2]
            body_size = sorted(ln.size for ln in lines)[len(lines) // 2] if lines else 0
            for n, h in enumerate(headers):
                # Direction and days from the lines above this header.
                start = headers[n - 1] + 1 if n else 0
                day_label = None
                for ln in reversed(lines[start:h]):
                    t = ln.text
                    if day_label is None and DAY_WORD_RE.search(t) and len(t) < 80:
                        day_label = t
                    m = None if DAY_WORD_RE.search(t) else DIRECTION_RE.match(t)
                    if m and ln.size >= body_size * 1.3:
                        direction = {"from": m["from"].strip(), "to": m["to"].strip(),
                                     "via": (m["via"] or "").strip() or None}
                        break
                if day_label is None and tables:
                    day_label = tables[-1]["dayLabel"]  # a header with no new bar continues the last
                end = headers[n + 1] if n + 1 < len(headers) else len(lines)
                table = parse_table(lines[h], lines[h + 1:end])
                if not table["services"]:
                    continue
                table["dayLabel"] = re.sub(r"\s*continued\s*$", "", day_label or "Every day", flags=re.I)
                table["days"] = parse_days(table["dayLabel"], year)
                table["direction"] = direction
                tables.append(table)
    return merge_continued(tables)


def parse_table(header: Line, rows: list[Line]) -> dict:
    cols = sorted((w for w in header.words if w["text"].upper() in SERVICE_WORDS), key=lambda w: w["x0"])
    centers = [(w["x0"] + w["x1"]) / 2 for w in cols]
    gap = (centers[-1] - centers[0]) / max(len(centers) - 1, 1)
    bounds = [centers[0] - gap / 2] + [(a + b) / 2 for a, b in zip(centers, centers[1:])] + [centers[-1] + gap / 2]

    def column_of(w):
        c = (w["x0"] + w["x1"]) / 2
        for i in range(len(centers)):
            if bounds[i] <= c < bounds[i + 1]:
                return i
        return None

    services = [{"mode": w["text"].upper(), "note": None, "stops": []} for w in cols]
    stations: list[str] = []
    last_minutes = [None] * len(cols)
    for row in rows:
        label_words = [w for w in row.words if (w["x0"] + w["x1"]) / 2 < bounds[0]]
        cells: dict[int, str] = {}
        for w in row.words:
            if (w["x0"] + w["x1"]) / 2 >= bounds[0]:
                i = column_of(w)
                if i is not None:
                    cells[i] = (cells.get(i, "") + " " + w["text"]).strip()
        label = " ".join(w["text"] for w in sorted(label_words, key=lambda w: w["x0"]))
        if not label or not cells:
            continue
        if label.lower().startswith("service information"):
            for i, v in cells.items():
                services[i]["note"] = v
            continue
        if not any(TIME_RE.match(v) or DASH_RE.match(v) for v in cells.values()):
            continue
        name, kind = clean_label(label)
        if name not in stations:
            stations.append(name)
        s_idx = stations.index(name)
        for i, v in cells.items():
            m = TIME_RE.match(v)
            if not m:
                continue
            minutes = to_minutes(m[1], m[2])
            prev = last_minutes[i]
            while prev is not None and minutes < prev - 60:  # ran past midnight
                minutes += 24 * 60
            last_minutes[i] = minutes
            stops = services[i]["stops"]
            flag = m[3] or ""
            if kind == "dep" and stops and stops[-1][0] == s_idx:  # dep row after its arr row
                stops[-1][2] = minutes
            elif kind == "arr":
                stops.append([s_idx, minutes, None, flag])
            elif kind == "dep":
                stops.append([s_idx, None, minutes, flag])
            else:
                stops.append([s_idx, minutes, minutes, flag])
    services = [s for s in services if len(s["stops"]) >= 2]
    return {"stations": stations, "services": services}


def merge_continued(tables: list[dict]) -> list[dict]:
    """Join tables with the same direction and days (a 'continued' block)."""
    merged: list[dict] = []
    for t in tables:
        key = (str(t["direction"]), t["dayLabel"])
        target = next((m for m in merged if (str(m["direction"]), m["dayLabel"]) == key), None)
        if target is None:
            merged.append(t)
            continue
        remap = []
        for name in t["stations"]:
            if name not in target["stations"]:
                target["stations"].append(name)
            remap.append(target["stations"].index(name))
        for s in t["services"]:
            s["stops"] = [[remap[st[0]], *st[1:]] for st in s["stops"]]
            target["services"].append(s)
    return merged
