# 🚆 V/Line Arrivals

**When will I get home?** Set your departure station and home town once, press
**I'm departing now** when the train pulls out, and the app tells you when
you'll arrive — all things being equal.

**Live site:** https://sholtomaud.github.io/vline-arrivals/
· **Agentic Uplift cockpit:** https://sholtomaud.github.io/vline-arrivals/dashboard/

## How the estimate works

V/Line has no public real-time feed for regional trains, so the app reasons
from the timetable:

1. It finds the direct services from your station to your destination that
   run today, preferring a temporary timetable when one is in force.
2. When you press **I'm departing now**, it assumes you're on the **most recent
   scheduled departure** before that moment. If that was 17:38 and you pressed
   the button at 17:57, the train is taken to be **19 minutes late**.
3. It adds that delay to the scheduled arrival: 19:03 + 19 min = **19:22**.
4. The assumption is spelled out on screen, with buttons to say you're
   actually on the service before or after.

The trip is remembered on the device until you clear it (or until the
next morning).

## Architecture: GitHub Actions + GitHub Pages only

```
                ┌──────────────── weekly (and on push) ────────────────┐
 vline.com.au   │ deploy.yml                                            │
 master page ──►│ scraper/scrape.py                                     │
 + PDFs         │  • skip known regular PDFs (V/Line gives every upload │
                │    its own /getattachment/<GUID>/ link)               │
                │  • download new + temporary PDFs, sha256 them         │
                │  • parse only PDFs whose hash changed                 │
                │  • nothing changed → stop, no build, no deploy        │
                │ vite build (Boba app) → merge into gh-pages → Pages   │
                └───────────────────────────────────────────────────────┘
 gh-pages:  /            the app
            /data/       index.json (+ overall hash) and timetables/<id>.json
            /dashboard/  Agentic Uplift cockpit (uplift.yml)

 Browser:   localStorage  → your default from/home (mirrored to IndexedDB)
            IndexedDB     → timetables; re-fetched only when index.json's
                            hash differs from the stored one, and then only
                            the timetables whose sha256 changed
```

The parser reads word positions from the PDF: a line with several
`TRAIN`/`COACH` headings defines the columns, station names on the left
define the rows, the bar above gives the days ("Monday to Friday") and the
large heading gives the direction ("Melbourne to Wendouree"). Times like
`17.26u` keep their flag (`u` pick up only, `d` set down only); `–` means the
train doesn't stop.

## Setup (once)

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. Run **Actions → Scrape and Deploy → Run workflow** (tick *full* for the
   first run if you like). It scrapes, builds and deploys.
3. Optional, for the agentic workflows: add an `ANTHROPIC_API_KEY` secret, and
   create the labels `allow-test-change`, `allow-harness-change`,
   `agent-ready`.

## Development

Needs Node 26+ and Python 3.11+.

```sh
npm install
npm run dev                       # http://localhost:5173
npm test                          # unit tests (node --test)
pip install -r scraper/requirements-dev.txt
npm run test:scraper              # parser and gated-scrape tests
npm run scrape                    # real scrape into public/data (needs access to vline.com.au)
npx playwright test --project=chromium --project=production
```

`public/data/` is git-ignored: scraped data lives only on `gh-pages`.

## Agent-ready

This repository is uplifted with
[agentic-uplift](https://github.com/sholtomaud/agentic-uplift): tests and the
verification harness are sealed in `proof-lock.json` and checked on every
pull request by the Proof Tamper Gate, agents follow [AGENTS.md](AGENTS.md),
and autonomous issue resolution (`agent-resolve.yml`) only runs when the
proof-aware circuit breaker allows it.

## Limitations

- Direct services only; no connections between lines.
- "All things being equal": the train is assumed to neither make up nor lose
  more time. It is an estimate, not live tracking — check
  [vline.com.au](https://www.vline.com.au/) for disruptions.
- Public-holiday timetables are flagged when a PDF says so, but the app does
  not yet know Victoria's public holiday dates.
- Not affiliated with V/Line.

## License

[MIT](LICENSE)
