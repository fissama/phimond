"""Render individual Phimond controls at logical resolution, then nearest ×3."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
import re

ROOT = Path(__file__).resolve().parents[1]
SPEC = ROOT.parents[3] / ".ai/plan/phases/HDP-hd2d-polish/HDP-art-prompts-B.md"
INK = (11, 13, 20, 204)
WARM = (18, 14, 10, 204)
CLEAR = (0, 0, 0, 0)
IVORY = "#E8DDBF"
GOLD = "#C9A24A"
LIGHT = "#F0D48A"
UMBER = "#4A3512"
DARK = "#141C30"
MUTED = "#968569"
PIXELS = {"i": IVORY, "g": GOLD, "l": LIGHT, "b": UMBER, "m": MUTED}

LEAF = [
    ".....gli", "....glg.", "..i.ggb.", "...lg...", ".gg.l...",
    "glg..g..", "lgb...g.", "i......b",
]
BUD = [
    "....gllig.", "...lgb....", "..il..ggl.", ".ll..lg...",
    "gg..ll....", "lb.gl.glg.", "l.gl.gl...", "i.g..l.g..",
    "g.g..g..l.", ".........g",
]
SCROLL = [
    "..gllgg...gli...", ".lg...gl.gl.....", "gg..g..l.l...gg.",
    "l..glg.g.g..lg..", "l.g..g.g...gl...", "g..gg.gl..lg....",
    "gg...gl..lg.....", ".llgll..lg......", ".......lg.......",
    ".glg..lg..ggg...", "gl...lg..l...g..", "l...gl...g.l.g..",
    "i..gl.....gg.g..", "...g......ggg...", "..g...........g.",
    "...............l",
]
PORTRAIT = [
    "gggglllgi...", "g...g.......", "g..gl..lg...", "g.g.l.gl....",
    "lgl.glg.....", "l..gl..gg...", "l.gl..gl....", "ggl..gl.....",
    "i....g..l...", ".........g..", "..........l.", "...........g",
]
COMPASS = [
    "..llgi....", ".lg..b....", "lg.g...g..", "l.g.g.gl..", "g..g.gl...",
    "i...gl....", "b..gl..g..", "..gl..g...", "........l.", ".........g",
]


def catalog(ui=True):
    section = SPEC.read_text().split("## B2 —")[int(ui)]
    for row in section.splitlines():
        fields = [s.strip() for s in row.split("|")]
        if len(fields) < 6 or not fields[1].isdigit() or "×" not in fields[3]:
            continue
        name = fields[2].strip("`")
        size = tuple(map(int, fields[3].split("×")))
        match = re.search(r"\b\d+,\d+,\d+,\d+\b", fields[4])
        yield name, size, list(map(int, match[0].split(","))) if match else None


def corners(im, pattern):
    side = len(pattern)
    corner = Image.new("RGBA", (side, side))
    pen = ImageDraw.Draw(corner)
    for y, row in enumerate(pattern):
        for x, key in enumerate(row):
            if key in PIXELS:
                pen.point((x, y), PIXELS[key])
    for vertical in (False, True):
        part = ImageOps.flip(corner) if vertical else corner
        for horizontal in (False, True):
            im.alpha_composite(ImageOps.mirror(part) if horizontal else part,
                               (im.width - side if horizontal else 0,
                                im.height - side if vertical else 0))


def diamond(pen, x, y, radius, color, center):
    pen.polygon([(x, y-radius), (x+radius, y), (x, y+radius), (x-radius, y)], color)
    pen.point((x, y), center)


def rule(pen, length, y, fade):
    for x in range(length):
        edge = min(x, length-1-x)
        if edge >= fade or edge % (4 if edge < fade//2 else 2) == 0:
            pen.point((x, y), IVORY)


def selection(im, fade):
    bayer = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))
    for x in range(im.width):
        distance = min(x, im.width-1-x)
        for y in range(im.height):
            if 16 * (distance+1) > fade * bayer[y%4][distance%4]:
                im.putpixel((x, y), (240, 212, 138, 204))


# One character per logical pixel. The outside row and column are transparent.
MATRIX_COLORS = {
    "k": "#382315", "p": "#E9DDBF", "s": "#BB915E", "g": GOLD, "h": LIGHT,
    "j": "#2F5A4E", "t": "#61AB91", "b": "#88502E", "c": "#BD8050",
    "d": "#10272C", "a": "#76EDC9", "v": "#32B299", "i": "#251A10",
    "r": "#50191C", "w": "#9E2B25", "f": "#D64B31", "l": "#FFAD72",
}
ICONS = {
    "npc-role-main": (
        "............",
        ".......kkk..",
        ".....kkppsk.",
        "....kgpppsk.",
        "...kphgppsk.",
        "..kppkgkssk.",
        ".kkpkghgkk..",
        ".kpskgggk...",
        ".kksskkkgk..",
        ".kppkk.k.k..",
        "..kk........",
        "............",
    ),
    "npc-role-side": (
        "............",
        ".......kkk..",
        ".....kkppsk.",
        "....ktpppsk.",
        "...kpjtppsk.",
        "..kpppjtssk.",
        ".kkkppsjkk..",
        ".kpsksskjj..",
        ".kkskskj.j..",
        ".kppkk......",
        "..kk........",
        "............",
    ),
    "npc-role-shop": (
        "............",
        "...kk.kkk...",
        "...kcccbk...",
        "....kggk....",
        "...kccbbk...",
        "..kccbbbbk..",
        ".kccbbbbbbk.",
        ".kcbbkkbkkk.",
        ".kbbkhgkhgk.",
        ".kkbkggkggk.",
        "..kkkkkkkk..",
        "............",
    ),
    "mm-portal": (
        "........",
        "..vaav..",
        ".adddda.",
        ".adaada.",
        ".adadda.",
        ".vdaaav.",
        "..vddd..",
        "........",
    ),
    "mm-npc-shop": (
        "........",
        "..ghhg..",
        "...kk...",
        "..ghgg..",
        ".ghhggk.",
        ".ghgggk.",
        "..kkkk..",
        "........",
    ),
    "mm-npc-quest": (
        "........",
        "..hhhh..",
        ".hhihhg.",
        ".hhighg.",
        ".hggggg.",
        ".ggiggg.",
        "..gggg..",
        "........",
    ),
}
WAX = (
    "..rrrr..",
    ".rfllfr.",
    "rflwwffr",
    "rfwrwwfr",
    "rwwrrwwr",
    "rwwwwwrr",
    ".rwwrrr.",
    "..rrrr..",
)
ROUND3 = (*ICONS, "oc-close", "oc-close-hover", "oc-dialog-frame", "quest-tracker")


def stamp(pen, rows, x=0, y=0):
    for dy, row in enumerate(rows):
        for dx, key in enumerate(row):
            if key != ".":
                pen.point((x+dx, y+dy), MATRIX_COLORS[key])


def torn_paper(pen, width, height):
    # Variable-length tufts of exposed fibre; the seal stays in the 12×10 corner.
    top = (
        "2211100000111211" "1112221000111111" "0122111111110000" "0111100112222111" "0111111210000001"
        "1101122211110000" "0011111011111221" "1100000121111111" "1112221100111100" "0111100000111221"
    )
    bottom = (
        "2110001111122221" "1111111011000000" "1111211100000111" "1221111100111111" "1110000121111222"
        "1100011111101111" "2222110111001110" "0111112110000011" "1011111111100011" "1221111000011122"
    )
    assert len(top) == len(bottom) == width
    for x in range(width):
        upper, lower = int(top[x]), int(bottom[x])
        pen.line((x, upper, x, height-1-lower), (58, 46, 34, 204))
        if upper and x % 7 in (0, 1, 2):
            pen.point((x, upper), (99, 77, 52, 204))
        if lower and x % 5 in (0, 1):
            pen.point((x, height-1-lower), (79, 59, 41, 204))
    stamp(pen, WAX, width-10, 2)


def geometry(name, size):
    w, h = size
    im = Image.new("RGBA", size)
    pen = ImageDraw.Draw(im)
    bounds = (0, 0, w-1, h-1)
    if name in ICONS:
        rows = ICONS[name]
        assert len(rows) == h and all(len(row) == w for row in rows)
        stamp(pen, rows)
    elif name == "quest-tracker":
        torn_paper(pen, w, h)
    elif name in ("oc-frame", "oc-frame-focus"):
        focus = name.endswith("focus")
        pen.rectangle(bounds, INK)
        pen.rectangle((2, 2, w-3, h-3), outline=LIGHT if focus else IVORY)
        corners(im, BUD if focus else LEAF)
    elif name == "oc-frame-thin":
        pen.rectangle(bounds, INK, IVORY)
    elif name.startswith("oc-divider"):
        vertical = name.endswith("-v")
        length = max(size)
        line = Image.new("RGBA", (length, 6))
        brush = ImageDraw.Draw(line)
        rule(brush, length, 2, 24)
        diamond(brush, length//2, 2, 2, IVORY, GOLD)
        return line.transpose(Image.Transpose.TRANSPOSE) if vertical else line
    elif name.startswith("oc-cursor"):
        x = 1 if name.endswith("1") else 2
        pen.polygon([(x, 1), (x+2, 1), (x+10, 6), (x+10, 7), (x+2, 12),
                     (x, 12)], GOLD, UMBER)
        pen.line([(x+1, 11), (x+1, 2), (x+2, 2), (x+9, 6)], LIGHT)
        pen.polygon([(x+3, 4), (x+7, 6), (x+3, 7)], "#E4BB60")
    elif name in ("oc-row-select", "oc-dialog-choice-hover"):
        selection(im, 30 if name == "oc-row-select" else 10)
    elif name.startswith("oc-tab"):
        pen.rectangle(bounds, INK)
        if name.endswith("active"):
            pen.rectangle((0, h-2, w-1, h-1), GOLD)
            diamond(pen, w//2, h-3, 2, LIGHT, IVORY)
        else:
            pen.line((0, h-1, w-1, h-1), IVORY)
    elif name.startswith("oc-close"):
        color = LIGHT if name.endswith("hover") else IVORY
        pen.line((3, 3, 12, 12), color)
        pen.line((3, 12, 12, 3), color)
    elif name.startswith("oc-check"):
        pen.rectangle((1, 1, 12, 12), INK, IVORY)
        if name.endswith("on"):
            pen.line([(3, 6), (6, 9), (10, 4)], GOLD, 2)
            pen.line([(3, 5), (6, 8), (10, 3)], LIGHT)
    elif name == "oc-scroll-thumb":
        pen.rounded_rectangle((2, 0, 3, 23), 1, IVORY)
    elif name.startswith("oc-btn"):
        pressed = name.endswith("pressed")
        pen.ellipse((1, 1, w-2, h-2), (30, 42, 70, 204) if pressed else INK,
                    LIGHT if pressed else IVORY)
        pen.ellipse((4, 4, w-5, h-5), outline="#9E2B25" if "back" in name else GOLD)
    elif name == "oc-dpad":
        arm = [(41, 1), (70, 1), (74, 5), (74, 32), (79, 37), (106, 37)]
        points = []
        for _ in range(4):
            points.extend(arm)
            arm = [(111-y, x) for x, y in arm]
        pen.polygon(points, INK, IVORY)
        diamond(pen, 55, 55, 5, GOLD, IVORY)
        diamond(pen, 55, 55, 3, DARK, LIGHT)
    elif name.startswith("oc-dpad-arrow"):
        pen.polygon([(1, 17), (1, 15), (9, 2), (10, 2), (18, 15), (18, 17)],
                    LIGHT if name.endswith("pressed") else IVORY)
    elif name == "oc-chat-frame":
        pen.rectangle(bounds, INK)
        for x in (0, w-1):
            pen.line((x, 0, x, h-1), IVORY)
    elif name == "oc-dialog-frame":
        pen.rectangle(bounds, WARM, GOLD)
        pen.rectangle((3, 3, w-4, h-4), outline=MUTED)
        corners(im, SCROLL)
    elif name in ("oc-dialog-name", "npc-plate"):
        dialog = name == "oc-dialog-name"
        cut = 5 if dialog else 3
        pen.polygon([(cut, 0), (w-1, 0), (w-1-cut, h-1), (0, h-1)], WARM if dialog else INK)
        if dialog:
            pen.line((0, h-1, w-1-cut, h-1), GOLD)
    elif name.startswith("oc-dialog-next"):
        second = name.endswith("2")
        y = 1 + int(second)
        pen.polygon([(1, y), (10, y), (10, y+2), (6, y+6), (5, y+6), (1, y+2)],
                    LIGHT if second else GOLD)
    elif name == "oc-dialog-portrait":
        pen.rectangle((1, 1, 62, 62), outline=GOLD)
        corners(im, PORTRAIT)
    elif name == "oc-dialog-choice":
        pen.line((0, h-1, w-1, h-1), MUTED)
    elif name == "oc-minimap-frame":
        pen.rectangle(bounds, outline=IVORY)
        corners(im, COMPASS)
    elif name == "mm-player":
        pen.polygon([(1, 8), (1, 6), (4, 1), (5, 1), (8, 6), (8, 8),
                     (5, 7), (4, 7)], LIGHT, DARK)
        pen.line((4, 3, 4, 6), GOLD)
    elif name == "quest-arrow":
        pen.polygon([(1, 6), (5, 1), (6, 1), (10, 6), (10, 8), (7, 7),
                     (7, 10), (4, 10), (4, 7), (1, 8)], GOLD, UMBER)
        pen.line([(2, 6), (5, 3), (5, 9)], LIGHT)
    elif name == "area-title-sub":
        rule(pen, w, 9, 32)
        diamond(pen, 100, 9, 4, GOLD, IVORY)
        diamond(pen, 100, 9, 2, DARK, LIGHT)
        for x in (90, 110):
            diamond(pen, x, 9, 1, IVORY, GOLD)
    else:
        return None
    return im


def save(name, image):
    path = ROOT / name / "final.png"
    path.parent.mkdir(exist_ok=True)
    image.resize((image.width*3, image.height*3), Image.Resampling.NEAREST).save(path)


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--round3", action="store_true", help="Render only the ten returned controls")
    args = parser.parse_args()
    for name, size, slices in catalog():
        if args.round3 and name not in ROUND3:
            continue
        sprite = geometry(name, size)
        if sprite is not None:
            save(name, sprite)
