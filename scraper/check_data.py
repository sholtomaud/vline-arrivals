"""Checks scraped data for things that can't be right.

    python scraper/check_data.py [data-dir]

Fails (exit 1) if any station name isn't a plausible place name: digits,
"arr"/"dep", times, brackets or very long names all mean the parser read part
of the table as a name. Also reports timetables that parsed to nothing.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

# Letters, spaces and the punctuation real Victorian place names use
# ("St Albans", "Bacchus Marsh", "O'Briens", "Koo Wee Rup", "Mt. Beauty").
NAME = re.compile(r"^[A-Za-z][A-Za-z .'’&/-]*[A-Za-z.]$")


def problems(name: str) -> list[str]:
    out = []
    if not NAME.match(name):
        out.append("characters")
    if re.search(r"\b(arr|dep)\b", name, re.I):
        out.append("arr/dep")
    if len(name) > 40:
        out.append("too long")
    return out


def main() -> int:
    data = Path(sys.argv[1] if len(sys.argv) > 1 else "public/data")
    index = json.loads((data / "index.json").read_text())
    bad: dict[str, list[str]] = {}
    empty = []
    names = set()
    for e in index["timetables"]:
        if not e.get("tables"):
            empty.append(e["title"])
        for s in e.get("stations", []):
            names.add(s)
            if problems(s):
                bad.setdefault(e["title"], []).append(s)
    total_bad = sum(len(v) for v in bad.values())
    print(f"{len(index['timetables'])} timetables, {len(names)} distinct station names, "
          f"{total_bad} invalid, {len(empty)} timetables with no tables")
    for title, names_ in sorted(bad.items()):
        print(f"\n{title}:")
        for n in names_[:15]:
            print(f"  ✗ {n!r}  ({', '.join(problems(n))})")
        if len(names_) > 15:
            print(f"  … and {len(names_) - 15} more")
    for title in empty:
        print(f"  (no tables) {title}")
    return 1 if total_bad or empty else 0


if __name__ == "__main__":
    sys.exit(main())
