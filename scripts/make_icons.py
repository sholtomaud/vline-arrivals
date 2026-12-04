"""Generate every app icon and splash screen from one train glyph.

    python3 scripts/make_icons.py

Needs rsvg-convert (librsvg) and ImageMagick's convert. Writes PNGs into
public/icons/, public/favicon.ico, and the <link> tags between the
ICONS:START / ICONS:END markers in index.html. The output is committed, so
builds never need these tools; re-run only when the artwork changes.
"""

from __future__ import annotations

import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "icons"
PURPLE = "#7b2c83"
NAME = "V/Line Arrivals"

# The train, drawn on a 64-unit square, centred on (32, 32).
GLYPH = """
<rect x="18" y="11" width="28" height="33" rx="6" fill="#fff"/>
<rect x="22" y="16" width="20" height="10" rx="2" fill="{bg}"/>
<circle cx="25.5" cy="35.5" r="3" fill="{bg}"/>
<circle cx="38.5" cy="35.5" r="3" fill="{bg}"/>
<path d="M23 46l-5 7M41 46l5 7" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
"""


def svg_icon(rounded: bool, scale: float = 1.0) -> str:
    """scale < 1 shrinks the glyph into a maskable icon's safe zone."""
    bg = f'<rect width="64" height="64" rx="{14 if rounded else 0}" fill="{PURPLE}"/>'
    t = 32 * (1 - scale)
    glyph = f'<g transform="translate({t} {t}) scale({scale})">{GLYPH.format(bg=PURPLE)}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{bg}{glyph}</svg>'


def svg_splash(w: int, h: int, dpr: int) -> str:
    icon = min(w, h) * 0.28
    x, y = (w - icon) / 2, h * 0.40 - icon / 2
    s = icon / 64
    font = 22 * dpr
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
        f'<rect width="{w}" height="{h}" fill="{PURPLE}"/>'
        f'<g transform="translate({x} {y}) scale({s})">{GLYPH.format(bg=PURPLE)}</g>'
        f'<text x="{w / 2}" y="{y + icon + font * 2}" fill="#fff" font-family="Helvetica, Arial, sans-serif" '
        f'font-weight="700" font-size="{font}" text-anchor="middle">{NAME.replace("/", "/")}</text>'
        f"</svg>"
    )


def render(svg: str, out: Path, w: int, h: int | None = None) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False) as f:
        f.write(svg)
    subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h or w), "-o", str(out), f.name], check=True)
    Path(f.name).unlink()


# Portrait CSS size and pixel ratio of each iPhone / iPad screen. iOS shows the
# matching image while the installed app starts (it has no automatic splash).
SPLASH = [
    (440, 956, 3, "iPhone 16 Pro Max, 17 Pro Max"),
    (402, 874, 3, "iPhone 16 Pro, 17, 17 Pro"),
    (430, 932, 3, "iPhone 14 Pro Max, 15 Plus/Pro Max, 16 Plus"),
    (393, 852, 3, "iPhone 14 Pro, 15, 15 Pro, 16"),
    (428, 926, 3, "iPhone 12/13 Pro Max, 14 Plus"),
    (390, 844, 3, "iPhone 12, 13, 14, 12/13 Pro, 16e"),
    (375, 812, 3, "iPhone X, XS, 11 Pro, 12/13 mini"),
    (414, 896, 3, "iPhone XS Max, 11 Pro Max"),
    (414, 896, 2, "iPhone XR, 11"),
    (414, 736, 3, "iPhone 6+/7+/8 Plus"),
    (375, 667, 2, "iPhone 6/7/8, SE 2nd/3rd gen"),
    (320, 568, 2, "iPhone SE 1st gen"),
    (1024, 1366, 2, "iPad Pro 12.9\""),
    (834, 1194, 2, "iPad Pro 11\""),
    (820, 1180, 2, "iPad Air, iPad 10th gen"),
    (768, 1024, 2, "iPad, iPad mini (older)"),
    (744, 1133, 2, "iPad mini 6th gen"),
]

ANY = [48, 72, 96, 128, 144, 192, 256, 384, 512]
MASKABLE = [192, 512]
APPLE = [120, 152, 167, 180]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.png"):
        old.unlink()
    (ROOT / "public" / "favicon.svg").write_text(svg_icon(rounded=True) + "\n")
    for size in ANY:
        render(svg_icon(rounded=True), OUT / f"icon-{size}.png", size)
    for size in MASKABLE:  # full bleed, glyph inside the 80% safe circle
        render(svg_icon(rounded=False, scale=0.72), OUT / f"maskable-{size}.png", size)
    for size in APPLE:  # iOS rounds the corners itself and dislikes transparency
        render(svg_icon(rounded=False, scale=0.85), OUT / f"apple-touch-icon-{size}.png", size)
    for size in (16, 32, 48):
        render(svg_icon(rounded=True), OUT / f"favicon-{size}.png", size)
    subprocess.run(["convert", *(str(OUT / f"favicon-{s}.png") for s in (16, 32, 48)),
                    str(ROOT / "public" / "favicon.ico")], check=True)
    (OUT / "favicon-48.png").unlink()

    tags = [
        '<link rel="icon" href="favicon.ico" sizes="48x48" />',
        '<link rel="icon" type="image/svg+xml" href="favicon.svg" />',
        '<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png" />',
        '<link rel="icon" type="image/png" sizes="16x16" href="icons/favicon-16.png" />',
    ]
    tags += [f'<link rel="apple-touch-icon" sizes="{s}x{s}" href="icons/apple-touch-icon-{s}.png" />'
             for s in reversed(APPLE)]
    for w, h, dpr, devices in SPLASH:
        pw, ph = w * dpr, h * dpr
        name = f"splash-{pw}x{ph}.png"
        with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False) as f:
            f.write(svg_splash(pw, ph, dpr))
        subprocess.run(["rsvg-convert", "-o", str(OUT / name), f.name], check=True)
        subprocess.run(["convert", str(OUT / name), "-strip", "-colors", "16", str(OUT / name)], check=True)
        Path(f.name).unlink()
        tags.append(
            f'<!-- {devices} --><link rel="apple-touch-startup-image" href="icons/{name}" media="(device-width: {w}px) '
            f'and (device-height: {h}px) and (-webkit-device-pixel-ratio: {dpr}) and (orientation: portrait)" />'
        )

    index = ROOT / "index.html"
    html = index.read_text()
    block = "<!-- ICONS:START (scripts/make_icons.py) -->\n    " + "\n    ".join(tags) + "\n    <!-- ICONS:END -->"
    html = re.sub(r"<!-- ICONS:START.*?ICONS:END -->", block, html, flags=re.S)
    index.write_text(html)
    print(f"{len(list(OUT.glob('*.png')))} images in {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
