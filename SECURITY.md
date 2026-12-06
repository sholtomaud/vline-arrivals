# Security policy

## Reporting a vulnerability

Please do not open a public issue. Report it privately through
[GitHub's private vulnerability reporting](https://github.com/sholtomaud/vline-arrivals/security/advisories/new).

We aim to reply within 2 working days and to fix confirmed issues within 7 days.

## Scope

The site is static: it stores your settings, trips and the timetables in
your own browser (localStorage and IndexedDB) and sends nothing anywhere.
The app's own **Is it safe?** page (`/safety`) explains this to users, with
a build report from each deploy; keep it true when behaviour changes.
The scheduled workflow downloads PDFs from vline.com.au and parses them;
a malformed PDF should fail that one timetable, never the run or the site.

## Supported versions

Only the deployed `main` branch receives fixes.
