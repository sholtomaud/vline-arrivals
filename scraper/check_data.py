"""Checks scraped data for things that can't be right.

    python scraper/check_data.py [data-dir]

Fails (exit 1) if any station name the app offers isn't a plausible place
name (digits, "arr"/"dep", times, brackets or very long names), or a
timetable has no tables. With GTFS data the app offers GTFS names only; the
PDF fallback's names are reported but don't fail the check.
"""

from __future__ import annotations

import json
import sys as _sys
import re
import sys
from pathlib import Path

_sys.path.insert(0, str(Path(__file__).resolve().parent))
import catalogue  # noqa: E402

# Letters, spaces and the punctuation real Victorian place names use
# ("St Albans", "Bacchus Marsh", "O'Briens", "Koo Wee Rup", "Mt. Beauty"),
# and a qualifier for names shared by different places ("General Store, Nathalia").
NAME = re.compile(r"^[A-Za-z][A-Za-z .,'’&/-]*[A-Za-z.]$")


def problems(name: str) -> list[str]:
    out = []
    if not NAME.match(name):
        out.append("characters")
    if re.search(r"\b(arr|dep)\b", name, re.I):
        out.append("arr/dep")
    if len(name) > 60:
        out.append("too long")
    return out


def main() -> int:
    data = Path(sys.argv[1] if len(sys.argv) > 1 else "public/data")
    # With packs listed in their own files merged back in (catalogue.py).
    index = catalogue.read_index(data / "index.json")
    plain_index = json.loads((data / "index.json").read_text())
    entries = index["timetables"]
    gtfs = [e for e in entries if e.get("source") == "gtfs"]
    # The app offers GTFS names when there are any, so those must all be valid.
    offered = gtfs or entries
    bad: dict[str, list[str]] = {}
    names = set()
    for e in offered:
        for s in e.get("stations", []):
            names.add(s)
            if problems(s):
                bad.setdefault(e["title"], []).append(s)
    empty = [e["title"] for e in offered if not e.get("tables")]
    total_bad = sum(len(v) for v in bad.values())

    meta = index.get("gtfs")
    if meta:
        print(f"GTFS: {meta['routes']} routes from {meta['url']} "
              f"(modified {meta.get('lastModified')}, built {meta['builtOn']})")
        for clean, raw in (meta.get("oddNames") or {}).items():
            print(f"  odd GTFS stop name: {clean!r} from {raw!r}")
    else:
        print("GTFS: none (PDF timetables only)")
    def kb(es, plain=False):
        # What a phone downloads: the compact file (format 2) when there is one.
        paths = [data / ("timetables-v2" if e.get("compact") and not plain else "timetables") / f"{e['id']}.json"
                 for e in es]
        return sum(p.stat().st_size for p in paths if p.exists()) // 1024
    used = [e for e in entries if e.get("source") == "gtfs" or (e.get("temporary") and not e.get("superseded"))] \
        if gtfs else entries
    base = [e for e in used if not e.get("pack")]
    print(f"Download for a new phone: index {(data / 'index.json').stat().st_size // 1024} kB + "
          f"timetables {kb(base)} kB (all published: {kb(entries)} kB, of which GTFS {kb(gtfs)} kB)")
    packs: dict[str, list] = {}
    for e in entries:
        if e.get("pack"):
            packs.setdefault(e["pack"], []).append(e)
    for name, es in sorted(packs.items()):
        sizes = sorted(((kb([e]), e["title"]) for e in es), reverse=True)
        listed = (plain_index.get("packs", {}).get(name) or {}).get("catalogueBytes")
        print(f"Optional pack {name!r}: {len(es)} lines, {kb(es)} kB in all "
              + (f"(its own list {listed // 1024} kB) " if listed else "")
              + f"(plain files {kb(es, plain=True)} kB); largest: "
              + ", ".join(f"{t} {k} kB" for k, t in sizes[:3]))
    print(f"{len(entries)} timetables; {len(names)} station names offered, {total_bad} invalid, "
          f"{len(empty)} timetables with no tables")
    for title, names_ in sorted(bad.items()):
        print(f"\n{title}:")
        for n in names_[:15]:
            print(f"  ✗ {n!r}  ({', '.join(problems(n))})")
        if len(names_) > 15:
            print(f"  … and {len(names_) - 15} more")
    for title in empty:
        print(f"  (no tables) {title}")
    if gtfs:
        pdf_bad = sum(1 for e in entries if e.get("source") == "pdf" for s in e.get("stations", []) if problems(s))
        print(f"\nPDF fallback: {pdf_bad} unreadable station names in PDFs (not offered; they can't match anything)")
        for e in entries:
            if e.get("source") == "pdf" and e["temporary"]:
                state = "superseded by GTFS" if e.get("superseded") else "used as an override"
                print(f"  temporary: {e['title'][:70]} — GTFS has {e.get('gtfsMatch')} of its departures: {state}")
    return 1 if total_bad or empty else 0


if __name__ == "__main__":
    sys.exit(main())
