"""Turn a V/Line timetable PDF into structured JSON.

The parser works from word positions rather than from any one PDF's exact
layout:

* A line holding two or more TRAIN / COACH / BUS words is a table header.
  Each of those words marks a service column.
* Each later line, up to the next header, is a row: words left of the first
  column are its label (a station name, maybe ending in "arr" / "dep"), and
  words over a column are that service's value (a time such as 17.26u, a
  dash for "does not stop", or a note).
* Days come from the lines just above the header, split by position, since
  real timetables put blocks side by side ("Monday to Friday continued" over
  some columns, "Saturday" over the rest) and add per-column codes ("Thu",
  "Mon-Fri", "Tu, W, F"). A wide label applies to the columns from where it
  starts; a narrow one to the column under it. Day names, abbreviations,
  ranges and dates ("Monday 30 November to Friday 4 December",
  "Thu 10 & Fri 11 Dec") are understood, and each service gets its own days.
* The nearest large "X to Y" heading gives the direction.

Times are minutes after midnight of the service day; a column that runs past
midnight keeps counting up (00.15 after 23.50 becomes 1455).
"""

from __future__ import annotations

import io
import re
from dataclasses import dataclass, field
from datetime import date, timedelta

import pdfplumber

# Bump when parsing changes, so the next scrape re-parses every timetable once.
PARSER_VERSION = 8  # 4: GTFS station coordinates, platforms, booking flags; 5: Metro pack; 6: tram and ferry packs, tram stop names; 7: compact route files; 8: "Station St" is a street, not a station

SERVICE_WORDS = {"TRAIN", "COACH", "BUS"}
TIME_RE = re.compile(r"^(\d{1,2})[.:](\d{2})([a-zA-Z*]*)$")
DASH_RE = re.compile(r"^[-–—|]+$")
MONTHS = {m: i + 1 for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
MONTH_RE = r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?"

DAY_TOKENS = {
    0: ["monday", "mon", "m"], 1: ["tuesday", "tues", "tue", "tu"], 2: ["wednesday", "wed", "w"],
    3: ["thursday", "thurs", "thur", "thu", "th"], 4: ["friday", "fri", "f"],
    5: ["saturday", "sat", "sa"], 6: ["sunday", "sun", "su"],
}
TOKEN_DAY = {t: d for d, ts in DAY_TOKENS.items() for t in ts}
DAY_TOKEN_RE = re.compile(r"\b(" + "|".join(sorted(TOKEN_DAY, key=len, reverse=True)) + r")\b")
# Is there day information on a line at all? (No single letters here.)
DAY_WORD_RE = re.compile(
    r"\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|wed|thur?s?|fri|sat|sun)\b|\bweekends?\b|\bdaily\b|\bpublic hol|\bm\s*[-–]\s*f\b", re.I)
DIRECTION_RE = re.compile(r"^(?P<from>[A-Z][\w'’./& -]+?) to (?P<to>[A-Z][\w'’./& -]+?)(?: via (?P<via>.+))?$")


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


@dataclass
class Label:
    x0: float
    x1: float
    text: str
    size: float = 0.0

    @property
    def center(self) -> float:
        return (self.x0 + self.x1) / 2


def group_lines(words, tolerance=2.5):
    lines: list[Line] = []
    for w in sorted(words, key=lambda w: (round(w["top"], 1), w["x0"])):
        mid = (w["top"] + w["bottom"]) / 2
        if lines and abs(lines[-1].top - mid) <= tolerance:
            lines[-1].words.append(w)
        else:
            lines.append(Line(top=mid, words=[w]))
    return lines


def phrases(line: Line, gap: float = 9.0) -> list[Label]:
    """Split a line into runs of words separated by gaps wider than `gap`."""
    out: list[Label] = []
    for w in sorted(line.words, key=lambda w: w["x0"]):
        if out and w["x0"] - out[-1].x1 <= gap:
            out[-1].x1 = w["x1"]
            out[-1].text += " " + w["text"]
            out[-1].size = max(out[-1].size, w.get("size", 0))
        else:
            out.append(Label(w["x0"], w["x1"], w["text"], w.get("size", 0)))
    return out


def parse_dates(text: str, year: int | None, base_month: int | None = None) -> list[str]:
    """'Monday 30 November to Friday 4 December' -> every date in the range."""
    if not year:
        return []
    t = text.lower().replace("–", "-").replace("—", "-")
    found = [(m.start(), m.end(), int(m[1]), MONTHS[m[2][:3]] if m[2] else None)
             for m in re.finditer(rf"\b(\d{{1,2}})(?:st|nd|rd|th)?\b(?:\s+({MONTH_RE}))?", t)]
    found = [f for f in found if 1 <= f[2] <= 31]
    if not any(f[3] for f in found):
        return []
    # "14 to Wednesday 16 December": a day without a month takes the next month named.
    filled, month = [], None
    for f in reversed(found):
        month = f[3] or month
        filled.append((f[0], f[1], f[2], month))
    filled.reverse()
    base = base_month or next(m for *_, m in filled if m)

    def to_date(d: int, m: int | None) -> date | None:
        if not m:
            return None
        y = year + 1 if m < base - 6 else year - 1 if m > base + 6 else year
        try:
            return date(y, m, d)
        except ValueError:
            return None

    out: set[date] = set()
    i = 0
    while i < len(filled):
        start = to_date(filled[i][2], filled[i][3])
        if start and i + 1 < len(filled) and re.fullmatch(
                r"\s*(?:to|-|until|till)\s*(?:[a-z]+\s+)?", t[filled[i][1]:filled[i + 1][0]]):
            end = to_date(filled[i + 1][2], filled[i + 1][3])
            if end and 0 <= (end - start).days <= 62:
                out.update(start + timedelta(days=k) for k in range((end - start).days + 1))
                i += 2
                continue
        if start:
            out.add(start)
        i += 1
    return sorted(d.isoformat() for d in out)


def parse_weekdays(text: str) -> set[int]:
    t = re.sub(r"[–—]", "-", text.lower())
    t = re.sub(rf"\b\d{{1,2}}(?:st|nd|rd|th)?\b|\b{MONTH_RE}", " ", t)  # dates aren't days
    days: set[int] = set()
    tokens = list(DAY_TOKEN_RE.finditer(t))
    i = 0
    while i < len(tokens):
        a = TOKEN_DAY[tokens[i][1]]
        if i + 1 < len(tokens) and re.fullmatch(r"\s*(?:to|-)\s*", t[tokens[i].end():tokens[i + 1].start()]):
            b = TOKEN_DAY[tokens[i + 1][1]]
            days.update(range(a, b + 1) if a <= b else [*range(a, 7), *range(0, b + 1)])
            i += 2
            continue
        days.add(a)
        i += 1
    if re.search(r"\bweekends?\b", t):
        days.update([5, 6])
    if "daily" in t:
        days.update(range(7))
    return days


def parse_days(label: str, year: int | None = None, base_month: int | None = None) -> dict:
    days = parse_weekdays(label)
    return {
        "weekdays": sorted(days) if days else list(range(7)),
        "publicHolidays": "public hol" in label.lower(),
        "dates": parse_dates(label, year, base_month),
    }


def combine(bar: dict | None, code: dict | None) -> dict | None:
    """A column code ("Fri") narrows its block ("30 Nov to 4 Dec" -> 4 Dec)."""
    if not code:
        return bar
    if not bar:
        return code
    if bar["dates"] and not code["dates"]:
        dates = [d for d in bar["dates"] if date.fromisoformat(d).weekday() in code["weekdays"]]
        return {**code, "dates": dates or bar["dates"]}
    return code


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


def is_mode_header(ln: Line) -> bool:
    return sum(w["text"].upper() in SERVICE_WORDS for w in ln.words) >= 2


def is_info_header(ln: Line) -> bool:
    """A "Service Information" row with an entry per column (G, B, A, ...)."""
    return ln.text.lower().startswith("service information") and len(ln.words) - 2 >= 2


def find_headers(lines: list[Line]) -> list[int]:
    """TRAIN/COACH rows; or, in timetables without one, the Service Information row."""
    out = []
    for i, ln in enumerate(lines):
        if is_mode_header(ln):
            out.append(i)
        elif is_info_header(ln) and not (out and out[-1] >= i - 2 and is_mode_header(lines[out[-1]])):
            out.append(i)
    return out


def day_labels(lines: list[Line], header: Line) -> list[Label]:
    """Phrases with day information on the (up to two) lines just above a header."""
    out: list[Label] = []
    taken = 0
    for ln in reversed(lines):
        if header.top - ln.top > 70 or taken == 2:
            break
        labels = [p for p in phrases(ln) if DAY_WORD_RE.search(p.text) or parse_dates(p.text, 2000)]
        labels = [p for p in labels if len(p.text) < 90]
        if labels:
            out.extend(labels)
            taken += 1
    return out


def extract_pages(data: bytes) -> list[list[dict]]:
    """The words of each page with their positions: all the parser needs."""
    keys = ("text", "x0", "x1", "top", "bottom", "size")
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        return [[{k: (round(w[k], 2) if k != "text" else w[k]) for k in keys}
                 for w in page.extract_words(extra_attrs=["size"], keep_blank_chars=False)]
                for page in pdf.pages]


def parse_pdf(data: bytes, year: int | None = None, base_month: int | None = None) -> list[dict]:
    return parse_pages(extract_pages(data), year, base_month)


def parse_pages(pages: list[list[dict]], year: int | None = None, base_month: int | None = None) -> list[dict]:
    tables: list[dict] = []
    direction = None
    last_bar: str | None = None
    for words in pages:
        lines = group_lines(words)
        headers = find_headers(lines)
        body_size = sorted(ln.size for ln in lines)[len(lines) // 2] if lines else 0
        for n, h in enumerate(headers):
            start = headers[n - 1] + 1 if n else 0
            for ln in reversed(lines[start:h]):
                t = ln.text
                m = None if DAY_WORD_RE.search(t) else DIRECTION_RE.match(t)
                if m and ln.size >= body_size * 1.3:
                    to = re.split(r"\s+(?:including|incl\.?)\b", m["to"].strip())[0]
                    direction = {"from": m["from"].strip(), "to": to,
                                 "via": (m["via"] or "").strip() or None}
                    break
            labels = day_labels(lines[start:h], lines[h])
            end = headers[n + 1] if n + 1 < len(headers) else len(lines)
            table = parse_table(lines[h], lines[h + 1:end], labels, last_bar, year, base_month, body_size)
            last_bar = table.pop("_bar") or last_bar
            if not table["services"]:
                continue
            table["direction"] = direction
            tables.append(table)
    return tables


def parse_table(header: Line, rows: list[Line], labels: list[Label] | None = None,
                inherited: str | None = None, year: int | None = None, base_month: int | None = None,
                body_size: float = 0.0) -> dict:
    cols = sorted((w for w in header.words if w["text"].upper() in SERVICE_WORDS), key=lambda w: w["x0"])
    info_header = not cols
    if info_header:  # "Service Information G B G ...": every entry after the label is a column
        label_end = max(w["x1"] for w in header.words if w["text"].lower() in ("service", "information"))
        cols = sorted((w for w in header.words if w["x0"] > label_end), key=lambda w: w["x0"])
    centers = [(w["x0"] + w["x1"]) / 2 for w in cols]
    gap = (centers[-1] - centers[0]) / max(len(centers) - 1, 1)
    bounds = [centers[0] - gap / 2] + [(a + b) / 2 for a, b in zip(centers, centers[1:])] + [centers[-1] + gap / 2]

    def column_of(w):
        c = (w["x0"] + w["x1"]) / 2
        for i in range(len(centers)):
            if bounds[i] <= c < bounds[i + 1]:
                return i
        return None

    # Days for each column: the block label it falls under (wide, or set in a
    # larger font than the table), narrowed by a code right above it.
    labels = labels or []

    def is_bar(p: Label) -> bool:
        return p.x1 - p.x0 >= 1.4 * gap or (body_size > 0 and p.size >= body_size * 1.2)

    wide = sorted((p for p in labels if is_bar(p)), key=lambda p: p.x0)
    narrow = [p for p in labels if not is_bar(p)]
    col_days, col_label, bar_used = [], [], None
    for c in centers:
        bar = next((p for p in reversed(wide) if p.x0 <= c + gap * 0.5), wide[0] if wide else None)
        code = min((p for p in narrow if abs(p.center - c) < gap * 0.6), key=lambda p: abs(p.center - c), default=None)
        bar_text = clean_day(bar.text) if bar else inherited
        bar_used = bar_text or bar_used
        days = combine(parse_days(bar_text, year, base_month) if bar_text else None,
                       parse_days(code.text, year, base_month) if code else None)
        col_days.append(days or parse_days("", year))
        col_label.append(" · ".join(x for x in [bar_text, code.text if code else None] if x) or "Every day")

    services = [{"mode": "TRAIN" if info_header else w["text"].upper(), "note": w["text"] if info_header else None,
                 "dayLabel": col_label[i], "days": col_days[i], "stops": []}
                for i, w in enumerate(cols)]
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
                # A note naming days ("Mon-Thu", "Fri only") restricts that service.
                if DAY_WORD_RE.search(v):
                    services[i]["days"] = combine(services[i]["days"], parse_days(v, year, base_month))
                    services[i]["dayLabel"] += f" · {v}"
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
    labels_used = list(dict.fromkeys(s["dayLabel"] for s in services))
    weekdays = sorted({d for s in services for d in s["days"]["weekdays"]})
    dates = sorted({d for s in services for d in s["days"]["dates"]})
    return {
        "dayLabel": " / ".join(labels_used) or "Every day",
        "days": {"weekdays": weekdays, "publicHolidays": any(s["days"]["publicHolidays"] for s in services),
                 "dates": dates},
        "stations": stations,
        "services": services,
        "_bar": bar_used,
    }


def clean_day(text: str) -> str:
    return re.sub(r"\s*(?:continued|cont\.?)\s*$", "", text, flags=re.I).strip()


def describe_layout(data: bytes, pages: int = 2) -> str:
    """Words and positions of the first pages, for diagnosing a PDF that parsed to nothing."""
    out = []
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        for p, page in enumerate(pdf.pages[:pages]):
            out.append(f"=== page {p + 1} ({page.width:.0f}x{page.height:.0f})")
            for ln in group_lines(page.extract_words(extra_attrs=["size"])):
                parts = " ".join(f"{w['text']}@{w['x0']:.0f}" for w in sorted(ln.words, key=lambda w: w["x0"]))
                out.append(f"{ln.top:6.1f} {ln.size:4.1f} | {parts}")
    return "\n".join(out)
