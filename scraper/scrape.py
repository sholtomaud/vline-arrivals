"""Download every V/Line master timetable PDF and write it out as JSON.

    python scraper/scrape.py [--out public/data] [--extra URL ...]

Writes:
  <out>/index.json             one entry per timetable, with its PDF's sha256
  <out>/timetables/<id>.json   the parsed tables of one PDF

Work is skipped wherever the previous run's index.json says it can be:

* V/Line gives each uploaded file its own /getattachment/<GUID>/ link, so a
  regular timetable whose link was already in the last index is not
  downloaded again.
* A new link, and every temporary timetable (they are often re-issued at
  the same link), is downloaded and hashed; it is parsed only if its sha256
  differs from the last run's.
* --full downloads and hashes everything (parsing still only on a change).
* A timetable parsed by an older PARSER_VERSION is downloaded and parsed
  again once, so parser fixes reach data whose PDFs haven't changed.

index.json carries one overall "hash" of every timetable's sha256 and dates,
so the site (and the browser) can tell at a glance whether anything changed.
Prints "changed" or "unchanged" last, and writes changed=true|false to
$GITHUB_OUTPUT when run in GitHub Actions.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import time
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin

sys.path.insert(0, str(Path(__file__).parent))
from parse_pdf import PARSER_VERSION, describe_layout, extract_pages, parse_pdf  # noqa: E402

INDEX_URL = "https://www.vline.com.au/Timetables/Additional-pages/train-coach-master-timetables"
UA = "Mozilla/5.0 (compatible; vline-eta-bot/1.0; +https://github.com/)"
MONTHS = {m: i + 1 for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
DATE = r"(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})"


def fetch(url: str, tries: int = 3) -> bytes:
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception:
            if attempt == tries - 1:
                raise
            time.sleep(2 * (attempt + 1))
    raise RuntimeError("unreachable")


class LinkParser(HTMLParser):
    """Collects /getattachment/ links with their text and the heading above."""

    def __init__(self):
        super().__init__()
        self.links: list[dict] = []
        self.heading = ""
        self._in_heading = False
        self._href = None
        self._text: list[str] = []

    def handle_starttag(self, tag, attrs):
        if tag in ("h2", "h3", "h4"):
            self._in_heading, self.heading = True, ""
        if tag == "a":
            href = dict(attrs).get("href") or ""
            if "/getattachment/" in href:
                self._href, self._text = href, []

    def handle_endtag(self, tag):
        if tag in ("h2", "h3", "h4"):
            self._in_heading = False
        if tag == "a" and self._href:
            self.links.append({"href": self._href, "text": " ".join("".join(self._text).split()),
                               "section": self.heading.strip()})
            self._href = None

    def handle_data(self, data):
        if self._in_heading:
            self.heading += data
        if self._href:
            self._text.append(data)


def iso(d: str, m: str, y: str) -> str:
    return f"{int(y):04d}-{MONTHS[m.lower()[:3]]:02d}-{int(d):02d}"


def describe(link: dict) -> dict:
    """Title, kind and validity dates from a link's text."""
    text = link["text"]
    title = re.split(r"\s*Effective:?", text)[0].strip() or text
    valid_from = valid_to = None
    m = re.search(rf"Effective:?\s*{DATE}(?:\s*[-–]\s*{DATE})?", text)
    if m:
        valid_from = iso(*m.group(1, 2, 3))
        if m.group(4):
            valid_to = iso(*m.group(4, 5, 6))
    guid = re.search(r"/getattachment/([0-9a-f-]{36})", link["href"])
    return {
        "id": guid.group(1) if guid else hashlib.sha1(link["href"].encode()).hexdigest()[:16],
        "title": title,
        "url": urljoin(INDEX_URL, link["href"]),
        "temporary": "temporary" in title.lower(),
        "validFrom": valid_from,
        "validTo": valid_to,
        "sections": [link["section"]] if link["section"] else [],
    }


def list_timetables(extra: list[str]) -> list[dict]:
    parser = LinkParser()
    parser.feed(fetch(INDEX_URL).decode("utf-8", "replace"))
    by_id: dict[str, dict] = {}
    for link in parser.links:
        entry = describe(link)
        if entry["id"] in by_id:
            for s in entry["sections"]:
                if s not in by_id[entry["id"]]["sections"]:
                    by_id[entry["id"]]["sections"].append(s)
        else:
            by_id[entry["id"]] = entry
    for url in extra:
        entry = describe({"href": url, "text": url.rsplit("/", 1)[-1].replace("-", " "), "section": ""})
        by_id.setdefault(entry["id"], entry)
    return list(by_id.values())


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="public/data")
    ap.add_argument("--extra", nargs="*", default=[], help="more PDF URLs to include")
    ap.add_argument("--full", action="store_true", help="re-download every PDF to check its hash")
    ap.add_argument("--dump-words", metavar="DIR", help="also write each downloaded PDF's word positions here")
    args = ap.parse_args()
    out = Path(args.out)
    (out / "timetables").mkdir(parents=True, exist_ok=True)
    index_path = out / "index.json"
    old = {e["id"]: e for e in json.loads(index_path.read_text())["timetables"]} if index_path.exists() else {}

    entries, changed, failures, downloads, parses = [], False, 0, 0, 0
    for entry in list_timetables(args.extra):
        prev = old.get(entry["id"])
        path = out / "timetables" / f"{entry['id']}.json"
        known = prev and prev.get("sha256") and path.exists() and prev.get("parserVersion") == PARSER_VERSION
        if known and not entry["temporary"] and not args.full:
            # Same link as last time: same file. Keep the parsed copy as is.
            entry.update({k: prev[k] for k in ("sha256", "tables", "stations", "parsedAt", "parserVersion") if k in prev})
            if prev != entry:
                changed = True
            entries.append(entry)
            continue
        try:
            pdf = fetch(entry["url"])
            downloads += 1
        except Exception as exc:  # keep the last good copy if V/Line hiccups
            print(f"! download failed {entry['title']}: {exc}", file=sys.stderr)
            failures += 1
            if prev:
                entries.append(prev)
            continue
        sha = hashlib.sha256(pdf).hexdigest()
        entry["sha256"] = sha
        if args.dump_words:
            words_dir = Path(args.dump_words)
            words_dir.mkdir(parents=True, exist_ok=True)
            (words_dir / f"{entry['id']}.json").write_text(json.dumps(
                {"title": entry["title"], "validFrom": entry["validFrom"], "pages": extract_pages(pdf)}))
        if known and prev["sha256"] == sha:
            entry.update({k: prev[k] for k in ("tables", "stations", "parsedAt", "parserVersion") if k in prev})
        else:
            try:
                year = int(entry["validFrom"][:4]) if entry["validFrom"] else None
                month = int(entry["validFrom"][5:7]) if entry["validFrom"] else None
                tables = parse_pdf(pdf, year, month)
            except Exception as exc:
                print(f"! parse failed {entry['title']}: {exc}", file=sys.stderr)
                tables = []
            parses += 1
            debug = out / "debug" / f"{entry['id']}.txt"
            if not tables:
                # Keep the PDF's word layout so the parser can be taught it.
                debug.parent.mkdir(exist_ok=True)
                try:
                    debug.write_text(f"{entry['title']}\n{entry['url']}\n\n{describe_layout(pdf)}\n")
                except Exception as exc:
                    debug.write_text(f"{entry['title']}\nlayout dump failed: {exc}\n")
            elif debug.exists():
                debug.unlink()
            stations = sorted({s for t in tables for s in t["stations"]})
            path.write_text(json.dumps({"id": entry["id"], "title": entry["title"], "tables": tables},
                                       separators=(",", ":")))
            entry.update(tables=len(tables), stations=stations, parserVersion=PARSER_VERSION,
                         parsedAt=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))
            print(f"~ parsed {entry['title']}: {len(tables)} tables, {len(stations)} stations")
        if prev != entry:
            changed = True
        entries.append(entry)

    live = {e["id"] for e in entries}
    for stale in [*(out / "timetables").glob("*.json"), *(out / "debug").glob("*.txt")]:
        if stale.stem not in live:
            stale.unlink()
            changed = True
    if changed or not index_path.exists():
        entries.sort(key=lambda e: e["title"])
        overall = hashlib.sha256(json.dumps(
            [[e["id"], e.get("sha256"), e["validFrom"], e["validTo"]] for e in entries]).encode()).hexdigest()
        index_path.write_text(json.dumps({"source": INDEX_URL, "hash": overall, "timetables": entries}, indent=1))
    print(f"{len(entries)} timetables, {downloads} downloaded, {parses} parsed")
    print("changed" if changed else "unchanged")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(f"changed={'true' if changed else 'false'}\n")
    return 1 if failures and not entries else 0


if __name__ == "__main__":
    sys.exit(main())
