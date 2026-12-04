"""Builds a PDF laid out like a V/Line master timetable, for the parser tests.

Page 1 copies the Ballarat Line "Melbourne to Wendouree, Monday to Friday
continued" block (effective 23 August 2026). Page 2 is an invented Saturday
block in the other direction that runs past midnight. Page 3 copies a layout
seen in the real PDFs: two day blocks side by side under one header row
("Monday to Friday continued" and "Saturday"), with a "Fri" code over one
column.

build_temporary() copies the shape of the 30 Nov - 6 Dec 2026 Ballarat
temporary timetable: a date-range heading, trains that terminate at Ballarat
and replacement coaches on to Wendouree.
"""

from reportlab.lib.pagesizes import landscape, A4
from reportlab.pdfgen import canvas

DOWN = [
    ("SOUTHERN CROSS", "dep", "17.18 17.21 17.38 17.42 17.58 18.05 18.18 18.25 18.48 19.28 20.08 20.48"),
    ("Footscray", "", "17.26u 17.29u 17.46u 17.50u 18.06u 18.13u 18.26u 18.33u 18.56u 19.36u 20.16u 20.56u"),
    ("Sunshine", "", "17.31u 17.34u 17.51u 17.55u 18.11u 18.18u 18.31u 18.38u 19.01u 19.41u 20.21u 21.01u"),
    ("Ardeer", "", "– 17.38 – 17.59 – 18.22 – 18.42 19.05 19.45 20.25 21.05"),
    ("Deer Park", "", "17.36 – 17.56 – 18.17 – 18.36 – 19.08 19.48 20.28 21.08"),
    ("Caroline Springs", "", "– 17.45 – 18.05 – 18.29 – 18.48 19.12 19.52 20.32 21.12"),
    ("Rockbank", "", "17.44 – 18.04 – 18.26 – – 18.54 19.17 19.57 20.37 21.17"),
    ("Cobblebank", "", "– 17.53 – 18.13 – 18.37 – 18.58 19.21 20.01 20.41 21.21"),
    ("Melton", "", "– 17.57 – 18.17 – 18.42 18.48 19.04 19.25 20.05 20.45 21.25"),
    ("Bacchus Marsh", "", "17.56 18.09 18.16 18.29 18.38 _ 18.56 19.18 19.33 20.13 20.53 21.33"),
    ("Ballan", "", "18.14 _ 18.34 _ 18.56 _ 19.16 _ 19.51 20.31 21.11 21.51"),
    ("BALLARAT", "arr", "18.36 _ 18.54 _ 19.17 _ 19.36 _ 20.12 20.51 21.31 22.11"),
    ("BALLARAT", "dep", "18.38 _ 18.56 _ 19.20 _ 19.39 _ 20.15 20.54 21.34 22.14"),
    ("WENDOUREE", "arr", "18.45 _ 19.03 _ 19.27 _ 19.46 _ 20.22 21.01 21.41 22.21"),
]

UP = [
    ("WENDOUREE", "dep", "21.40 22.40 23.30"),
    ("BALLARAT", "arr", "21.47 22.47 23.37"),
    ("BALLARAT", "dep", "21.50 22.50 23.40"),
    ("Ballan", "", "22.09 23.09 23.59"),
    ("Bacchus Marsh", "", "22.24 23.24 00.14"),
    ("Sunshine", "", "22.49d 23.49d 00.39d"),
    ("Footscray", "", "22.54d 23.54d 00.44d"),
    ("SOUTHERN CROSS", "arr", "23.03 00.03 00.53"),
]


SIDE_BY_SIDE = [
    ("SOUTHERN CROSS", "dep", "21.28 22.28 23.28 08.05 09.05 10.05"),
    ("Bacchus Marsh", "", "22.13 23.13 00.13 08.50 09.50 10.50"),
    ("BALLARAT", "arr", "22.51 23.51 00.51 09.28 10.28 11.28"),
]

TEMP_DOWN = [
    ("SOUTHERN CROSS", "dep", "17.38 _ 17.58 _"),
    ("Footscray", "", "17.46u _ 18.06u _"),
    ("Bacchus Marsh", "", "18.16 _ 18.38 _"),
    ("BALLARAT", "arr", "18.54 _ 19.17 _"),
    ("BALLARAT", "dep", "_ 19.00 _ 19.25"),
    ("WENDOUREE", "arr", "_ 19.12 _ 19.37"),
]


DEER_PARK = [
    ("SOUTHERN CROSS", "dep", "04.46 05.13 05.33 05.51"),
    ("Footscray", "", "04.54u 05.21u 05.41u 05.59u"),
    ("Sunshine", "", "04.59u 05.26u 05.46u 06.04u"),
    ("Ardeer", "", "– 05.30 – 06.08"),
    ("DEER PARK", "arr", "05.04 05.33 05.51 06.11"),
]


def table(c, top, day, rows, notes=None, title=None, bars=None, codes=None, modes=None, mode_row=True):
    n = len(rows[0][2].split())
    x0, colw, label_w = 50, 62, 210
    if title:
        c.setFont("Helvetica-Bold", 22)
        c.drawString(x0, top, title[0])
        c.setFont("Helvetica", 22)
        c.drawString(x0 + c.stringWidth(title[0] + " ", "Helvetica-Bold", 22), top, title[1])
        top -= 30
    bars = bars or [(0, day)]
    for k, (start, text) in enumerate(bars):
        stop = bars[k + 1][0] if k + 1 < len(bars) else n
        c.setFillColorRGB(0.25, 0.25, 0.25)
        c.rect(x0 + label_w + start * colw + 1, top - 6, (stop - start) * colw - 2, 20, fill=1, stroke=0)
        c.setFillColorRGB(1, 1, 1)
        c.setFont("Helvetica-Bold", 13)
        c.drawString(x0 + label_w + start * colw + 4, top, text)
    c.setFillColorRGB(0, 0, 0)
    if codes:
        top -= 13
        c.setFont("Helvetica", 8)
        for i, code in codes.items():
            c.drawRightString(x0 + label_w + (i + 1) * colw - 4, top, code)
    top -= 20
    c.setFont("Helvetica-Bold", 9)
    if mode_row:
        c.drawString(x0, top, "Service")
        for i in range(n):
            c.drawRightString(x0 + label_w + (i + 1) * colw - 4, top, (modes or ["TRAIN"] * n)[i])
        top -= 13
    c.drawString(x0, top, "Service Information")
    for i, note in (notes or {}).items():
        c.drawRightString(x0 + label_w + (i + 1) * colw - 4, top, note)
    c.setFont("Helvetica", 9)
    for name, kind, cells in rows:
        top -= 13
        c.drawString(x0, top, name)
        if kind:
            c.setFont("Helvetica-Oblique", 8)
            c.drawRightString(x0 + label_w - 6, top, kind)
            c.setFont("Helvetica", 9)
        for i, v in enumerate(cells.split()):
            if v != "_":
                c.drawRightString(x0 + label_w + (i + 1) * colw - 4, top, v)
    return top


def build(path):
    c = canvas.Canvas(str(path), pagesize=landscape(A4))
    c.setFont("Helvetica-Bold", 34)
    c.drawString(50, 540, "Ballarat Line")
    c.setFont("Helvetica", 8)
    c.drawRightString(790, 520, "Effective 23 August 2026")
    table(c, 480, "Monday to Friday continued", DOWN, notes={6: "A"},
          title=("Melbourne to Wendouree", "via Ballarat"))
    c.setFont("Helvetica", 7)
    c.drawString(50, 60, "u – Pick up only. d – Set down only. A – Connects with coach at Ballarat.")
    c.showPage()
    table(c, 520, "Saturday", UP, title=("Wendouree to Melbourne", "via Ballarat"))
    c.showPage()
    table(c, 520, None, SIDE_BY_SIDE, title=("Melbourne to Ballarat", "late and weekend"),
          bars=[(0, "Monday to Friday continued"), (3, "Saturday")], codes={2: "Fri"})
    c.showPage()
    c.save()


def build_info_header(path):
    """Like the Deer Park timetable: no TRAIN row, columns marked only by Service Information letters."""
    c = canvas.Canvas(str(path), pagesize=A4)
    c.setFont("Helvetica-Bold", 28)
    c.drawString(36, 790, "Deer Park via Ardeer")
    table(c, 740, "Monday to Friday", DEER_PARK, title=("Melbourne to Deer Park", ""),
          notes={0: "G", 1: "B", 2: "G", 3: "B"}, mode_row=False)
    c.showPage()
    c.save()


def build_temporary(path):
    c = canvas.Canvas(str(path), pagesize=landscape(A4))
    c.setFont("Helvetica-Bold", 26)
    c.drawString(50, 540, "Ballarat and Ararat lines temporary timetable")
    table(c, 480, "Monday 30 November to Friday 4 December", TEMP_DOWN,
          title=("Melbourne to Wendouree", "including Ararat"), modes=["TRAIN", "COACH", "TRAIN", "COACH"])
    c.showPage()
    c.save()


if __name__ == "__main__":
    import sys
    build(sys.argv[1] if len(sys.argv) > 1 else "fixture.pdf")
