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
With --gtfs, Victoria's GTFS Schedule feed is the main source (one JSON file
per V/Line train or coach route) and the PDFs become a fallback: regular PDF
timetables are marked `fallback` (the app uses them only if there is no GTFS
data), and a temporary PDF timetable is marked `superseded` when GTFS already
has its departures. The GTFS zip is only downloaded when the catalogue says
it changed, or the published dates are a week old.

Prints "changed" or "unchanged" last, and writes changed=true|false to
$GITHUB_OUTPUT when run in GitHub Actions.
"""

from __future__ import annotations

import argparse
import io
import traceback
import zipfile
import hashlib
import json
import os
import re
import sys
import time
from datetime import date, timedelta
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin

sys.path.insert(0, str(Path(__file__).parent))
from parse_pdf import PARSER_VERSION, describe_layout, extract_pages, parse_pdf  # noqa: E402
import catalogue  # noqa: E402
import compact  # noqa: E402
import gtfs  # noqa: E402

INDEX_URL = "https://www.vline.com.au/Timetables/Additional-pages/train-coach-master-timetables"
# Victoria's GTFS Schedule (Department of Transport and Planning, CC BY 4.0).
GTFS_CATALOGUE = "https://opendata.transport.vic.gov.au/api/3/action/package_show?id=gtfs-schedule"
GTFS_FALLBACK_URL = ("https://opendata.transport.vic.gov.au/dataset/3f4e292e-7f8a-4ffe-831f-1953be0fe448/"
                     "resource/8af7737c-5c9e-4022-aa98-911aa04370a7/download/gtfs.zip")
GTFS_DAYS = 62  # how far ahead to publish service dates
REGION_DAYS = 21  # other regions: three weeks (works warnings look two ahead), for size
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


def resolve_gtfs() -> tuple[str, str | None]:
    """The current gtfs.zip URL and its last-modified stamp, from the portal's catalogue."""
    try:
        meta = json.loads(fetch(GTFS_CATALOGUE))
        zips = [r for r in meta["result"]["resources"]
                if (r.get("format") or "").upper() == "ZIP" and r.get("url", "").lower().endswith(".zip")]
        zips.sort(key=lambda r: r.get("last_modified") or r.get("created") or "", reverse=True)
        if zips:
            return zips[0]["url"], zips[0].get("last_modified") or zips[0].get("created")
    except Exception as exc:
        print(f"! GTFS catalogue unavailable ({exc}); using the known download link", file=sys.stderr)
    return GTFS_FALLBACK_URL, None


def scrape_gtfs(args, out: Path, old_index: dict) -> tuple[list[dict], dict | None]:
    """GTFS route entries and the feed's metadata; the previous ones if anything fails."""
    old_meta = old_index.get("gtfs")
    old_entries = [e for e in old_index.get("timetables", []) if e.get("source") == "gtfs"]
    today = date.fromisoformat(args.today) if args.today else date.today()
    try:
        if args.gtfs_zip:
            url, stamp, data = args.gtfs_zip, None, Path(args.gtfs_zip).read_bytes()
        else:
            url, stamp = resolve_gtfs()
            fresh = old_meta and (today - date.fromisoformat(old_meta["builtOn"])).days < 7
            if (fresh and stamp and old_meta.get("url") == url and old_meta.get("lastModified") == stamp
                    and old_meta.get("parserVersion") == PARSER_VERSION and not args.full):
                print("= GTFS unchanged since last run; not downloading")
                return old_entries, old_meta
            data = fetch(url)
        sha = hashlib.sha256(data).hexdigest()
        if (old_meta and old_meta.get("sha256") == sha and old_meta.get("builtOn") == today.isoformat()
                and old_meta.get("parserVersion") == PARSER_VERSION):
            return old_entries, old_meta
        start, end = today - timedelta(days=1), today + timedelta(days=GTFS_DAYS)
        routes = gtfs.build(data, start, end)
    except Exception as exc:
        print(f"! GTFS failed ({exc}); keeping the last good copy", file=sys.stderr)
        return old_entries, old_meta
    if not routes:
        print("! GTFS produced no routes; keeping the last good copy", file=sys.stderr)
        return old_entries, old_meta
    entries = []
    for r in routes:
        file_sha = gtfs.write_route(out / "timetables" / f"{r['id']}.json", r)
        entries.append({
            "id": r["id"], "title": r["title"], "url": url, "source": "gtfs", "temporary": False,
            "validFrom": start.isoformat(), "validTo": r.get("validTo", end.isoformat()), "sha256": file_sha,
            **write_compact(out, r),
            "stations": r["stations"], "tables": len(r["tables"]), "sections": [r["mode"].title()],
            **({"pack": r["pack"]} if r.get("pack") else {}),
        })
    meta = {"url": url, "lastModified": stamp, "sha256": sha, "builtOn": today.isoformat(),
            "parserVersion": PARSER_VERSION, "routes": len(entries),
            "licence": "Department of Transport and Planning, CC BY 4.0",
            "oddNames": dict(sorted(gtfs.ODD_NAMES.items()))}
    print(f"~ GTFS: {len(entries)} routes, {sum(len(e['stations']) for e in entries)} route-stops")
    return entries, meta


def write_compact(out: Path, r: dict) -> dict:
    """The route in format 2 (compact.py) beside the plain file; {"compact": its sha256}, or {}.

    The plain file stays for app versions that don't read format 2 yet.
    """
    body = compact.pack({"id": r["id"], "title": r["title"], "tables": r["tables"]})
    if body is None:
        return {}
    text = compact.dumps(body)
    (out / "timetables-v2").mkdir(parents=True, exist_ok=True)
    (out / "timetables-v2" / f"{r['id']}.json").write_text(text)
    return {"compact": compact.sha256(text)}


def download_path(out: Path, e: dict) -> Path:
    """The file a phone downloads for an entry: the compact one when there is one."""
    return out / ("timetables-v2" if e.get("compact") else "timetables") / f"{e['id']}.json"


REGIONS_FILE = Path(__file__).resolve().parent.parent / "src" / "regions.json"


def load_regions() -> list[dict]:
    """The networks the app covers (src/regions.json, also bundled into the app); Victoria first."""
    return json.loads(REGIONS_FILE.read_text())["regions"]


def scrape_region(args, out: Path, old_index: dict, region: dict) -> tuple[list[dict], dict | None]:
    """Another region's GTFS feed (rail, plus its packs); the previous data if anything fails."""
    old_meta = old_index.get("gtfs")
    old_entries = old_index.get("timetables", [])
    today = date.fromisoformat(args.today) if args.today else date.today()
    url = args.gtfs_zip or region["gtfs"]
    data = b""
    try:
        data = Path(args.gtfs_zip).read_bytes() if args.gtfs_zip else fetch(url)
        sha = hashlib.sha256(data).hexdigest()
        if (old_meta and old_meta.get("sha256") == sha and old_meta.get("builtOn") == today.isoformat()
                and old_meta.get("parserVersion") == PARSER_VERSION and not args.full):
            return old_entries, old_meta
        start, end = today - timedelta(days=1), today + timedelta(days=REGION_DAYS)
        packs = {p: info["routeTypes"] for p, info in region.get("packs", {}).items() if info.get("routeTypes")}
        routes = gtfs.build_flat(data, start, end, region["id"], region.get("routeTypes"), packs)
    except Exception as exc:
        # Say where, so a new feed's quirk can be fixed from the report.
        where = traceback.extract_tb(exc.__traceback__)[-1]
        print(f"! {region['id']} GTFS failed ({type(exc).__name__}: {exc} at {Path(where.filename).name}:"
              f"{where.lineno} {where.line}); keeping the last good copy", file=sys.stderr)
        if data:  # what the files start with, to see the feed's layout
            try:
                z = zipfile.ZipFile(io.BytesIO(data))
                for n in z.namelist()[:30]:
                    head = z.read(n)[:200].split(b"\n", 1)[0] if n.endswith(".txt") else b""
                    print(f"    {n}: {head!r}", file=sys.stderr)
            except Exception:
                pass
        return old_entries, old_meta
    if not routes:
        print(f"! {region['id']} GTFS produced no routes; keeping the last good copy", file=sys.stderr)
        return old_entries, old_meta
    entries = []
    for r in routes:
        file_sha = gtfs.write_route(out / "timetables" / f"{r['id']}.json", r)
        entries.append({
            "id": r["id"], "title": r["title"], "url": url, "source": "gtfs", "temporary": False,
            "validFrom": start.isoformat(), "validTo": end.isoformat(), "sha256": file_sha,
            **write_compact(out, r),
            "stations": r["stations"], "tables": len(r["tables"]),
            "sections": [r["mode"].replace("_", " ").title()],
            **({"pack": r["pack"]} if r.get("pack") else {}),
        })
    meta = {"url": url, "sha256": sha, "builtOn": today.isoformat(), "parserVersion": PARSER_VERSION,
            "routes": len(entries), "licence": region["credit"],
            "oddNames": dict(sorted(gtfs.ODD_NAMES.items()))}
    print(f"~ {region['id']} GTFS: {len(entries)} routes, {sum(len(e['stations']) for e in entries)} route-stops")
    return entries, meta


def mark_pdf_fallbacks(out: Path, pdf_entries: list[dict], gtfs_entries: list[dict]) -> None:
    """With GTFS data: regular PDFs are fallback only; temporary ones unless GTFS already has them."""
    if not gtfs_entries:
        for e in pdf_entries:
            e.pop("fallback", None)
            e.pop("superseded", None)
            e.pop("gtfsMatch", None)
        return
    gtfs_tables = [t for e in gtfs_entries
                   for t in json.loads((out / "timetables" / f"{e['id']}.json").read_text())["tables"]]
    window = (gtfs_entries[0]["validFrom"], gtfs_entries[0]["validTo"])
    for e in pdf_entries:
        e["source"] = "pdf"
        if not e["temporary"]:
            e["fallback"] = True
            continue
        a = max(e["validFrom"] or window[0], window[0])
        b = min(e["validTo"] or window[1], window[1])
        days = []
        d = date.fromisoformat(a)
        while d.isoformat() <= b and len(days) < 7:
            days.append(d.isoformat())
            d += timedelta(days=1)
        path = out / "timetables" / f"{e['id']}.json"
        try:
            share = gtfs.pdf_covered(json.loads(path.read_text())["tables"], gtfs_tables, days) if days and path.exists() else None
        except Exception as exc:  # a malformed PDF result shouldn't stop the run
            print(f"! couldn't compare {e['title']} with GTFS: {exc}", file=sys.stderr)
            share = None
        e["gtfsMatch"] = None if share is None else round(share, 2)
        e["superseded"] = share is not None and share >= 0.6
        print(f"  temporary PDF {e['title'][:50]}: GTFS has {e['gtfsMatch']} of its departures"
              f" -> {'superseded' if e['superseded'] else 'used as override'}")


def scrape_pdfs(args, out: Path, old: dict) -> tuple[list[dict], int, int, int]:
    entries, failures, downloads, parses = [], 0, 0, 0
    try:
        listing = list_timetables(args.extra)
    except Exception as exc:
        # V/Line's site is down or refusing us: keep the last PDFs and carry on.
        print(f"! V/Line timetable list unavailable ({exc}); keeping the last PDF timetables", file=sys.stderr)
        kept = [e for e in old.values() if e.get("source", "pdf") == "pdf"]
        return kept, 1, 0, 0
    for entry in listing:
        entry["source"] = "pdf"
        prev = old.get(entry["id"])
        path = out / "timetables" / f"{entry['id']}.json"
        known = prev and prev.get("sha256") and path.exists() and prev.get("parserVersion") == PARSER_VERSION
        if known and not entry["temporary"] and not args.full:
            # Same link as last time: same file. Keep the parsed copy as is.
            entry.update({k: prev[k] for k in ("sha256", "tables", "stations", "parsedAt", "parserVersion") if k in prev})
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
        entries.append(entry)
    return entries, failures, downloads, parses


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="public/data")
    ap.add_argument("--extra", nargs="*", default=[], help="more PDF URLs to include")
    ap.add_argument("--full", action="store_true", help="re-download every PDF (and GTFS) to check its hash")
    ap.add_argument("--dump-words", metavar="DIR", help="also write each downloaded PDF's word positions here")
    ap.add_argument("--gtfs", action="store_true", help="use Victoria's GTFS Schedule as the main source")
    ap.add_argument("--gtfs-zip", metavar="FILE", help="use this local gtfs.zip instead of downloading (implies --gtfs)")
    ap.add_argument("--today", metavar="YYYY-MM-DD", help="date to publish GTFS service dates from (default: today)")
    ap.add_argument("--region", default="vic", help="a region from src/regions.json (default: vic)")
    args = ap.parse_args()
    out = Path(args.out)
    (out / "timetables").mkdir(parents=True, exist_ok=True)
    index_path = out / "index.json"
    old_index = catalogue.read_index(index_path)
    old = {e["id"]: e for e in old_index.get("timetables", [])}

    region = next((r for r in load_regions() if r["id"] == args.region), None)
    if region is None:
        print(f"! unknown region {args.region!r}", file=sys.stderr)
        return 2
    if region["id"] != "vic":
        # Other regions: their GTFS feed only (V/Line's PDFs are Victoria's).
        gtfs_entries, gtfs_meta = scrape_region(args, out, old_index, region)
        pdf_entries, failures, downloads, parses = [], 0, 0, 0
    else:
        gtfs_entries, gtfs_meta = scrape_gtfs(args, out, old_index) if (args.gtfs or args.gtfs_zip) else ([], None)
        pdf_entries, failures, downloads, parses = scrape_pdfs(args, out, old)
        mark_pdf_fallbacks(out, pdf_entries, gtfs_entries)
    entries = sorted([*gtfs_entries, *pdf_entries], key=lambda e: (e.get("source") != "gtfs", e["title"]))

    live = {e["id"] for e in entries}
    removed = False
    compacts = {e["id"] for e in entries if e.get("compact")}
    for stale in [*(out / "timetables").glob("*.json"), *(out / "debug").glob("*.txt"),
                  *(f for f in (out / "timetables-v2").glob("*.json") if f.stem not in compacts)]:
        if stale.stem not in live or stale.parent.name == "timetables-v2":
            stale.unlink()
            removed = True
    overall = hashlib.sha256(json.dumps(
        [[e["id"], e.get("sha256"), e["validFrom"], e["validTo"], e.get("fallback"), e.get("superseded")]
         for e in entries]).encode()).hexdigest()
    index = {"source": INDEX_URL, "hash": overall, "timetables": entries}
    if gtfs_meta:
        index = {"source": INDEX_URL, "gtfs": gtfs_meta, "hash": overall, "timetables": entries}
    # Optional packs, with their download size, so Settings can say what turning one on costs.
    packs: dict[str, dict] = {}
    for e in entries:
        if e.get("pack"):
            p = packs.setdefault(e["pack"], {"routes": 0, "bytes": 0})
            p["routes"] += 1
            p["bytes"] += download_path(out, e).stat().st_size
    if packs:
        index["packs"] = packs
    if region["id"] != "vic":
        index = {"region": region["id"], "source": region["gtfs"], **{k: v for k, v in index.items() if k != "source"}}
    changed = removed or index != old_index
    if changed:
        # Packs listed in their own file (regions.json: "ownList") leave the index everyone downloads.
        own = {p for p, i in region.get("packs", {}).items() if i.get("ownList")}
        index_path.write_text(json.dumps(catalogue.split(index, own, out), indent=1))
    print(f"{len(entries)} timetables ({len(gtfs_entries)} from GTFS), {downloads} downloaded, {parses} parsed")
    print("changed" if changed else "unchanged")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(f"changed={'true' if changed else 'false'}\n")
    return 1 if failures and not entries else 0  # only when there's nothing at all to publish


if __name__ == "__main__":
    sys.exit(main())
