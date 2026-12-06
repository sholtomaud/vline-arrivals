"""Packs with their own list: index entries kept out of index.json.

Every phone downloads index.json. A pack with thousands of stops (Victoria's
buses) would make it several times bigger for everyone, so its entries go to
`packs/<pack>.json` instead: {"stops": [each stop name once, sorted],
"timetables": [entries whose `stations` are numbers into `stops`]}. The
index's `packs[<pack>]` gets `catalogue` (that file's sha256) and
`catalogueBytes`, and a phone fetches the file only when the pack isn't
turned off.

`read_index` puts an index back together, so the scraper and the checks see
every entry as before.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path


def sha256(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def split(index: dict, separate: set[str], out: Path) -> dict:
    """The index without the entries of `separate` packs, which are written to out/packs/."""
    packs = index.get("packs", {})
    written = separate & set(packs)
    for old in (out / "packs").glob("*.json"):
        if old.stem not in written:
            old.unlink()
    for pack in sorted(written):
        entries = [e for e in index["timetables"] if e.get("pack") == pack]
        stops = sorted({s for e in entries for s in e.get("stations", [])})
        number = {s: i for i, s in enumerate(stops)}
        listed = [{**e, "stations": [number[s] for s in e.get("stations", [])]} for e in entries]
        text = json.dumps({"stops": stops, "timetables": listed}, separators=(",", ":"))
        (out / "packs").mkdir(parents=True, exist_ok=True)
        (out / "packs" / f"{pack}.json").write_text(text)
        index["timetables"] = [e for e in index["timetables"] if e.get("pack") != pack]
        packs[pack] = {**packs[pack], "catalogue": sha256(text), "catalogueBytes": len(text.encode())}
    return index


def read_index(path: Path) -> dict:
    """index.json with its packs' own lists merged back in; {} when there is none."""
    if not path.exists():
        return {}
    index = json.loads(path.read_text())
    for pack, info in index.get("packs", {}).items():
        if "catalogue" not in info:
            continue
        listed = path.parent / "packs" / f"{pack}.json"
        if listed.exists():
            body = json.loads(listed.read_text())
            index["timetables"] += [{**e, "stations": [body["stops"][i] for i in e["stations"]]}
                                    for e in body["timetables"]]
        index["packs"][pack] = {k: v for k, v in info.items() if k not in ("catalogue", "catalogueBytes")}
    return index
